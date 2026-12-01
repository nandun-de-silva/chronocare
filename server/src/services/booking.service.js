'use strict';

const crypto = require('node:crypto');
const prisma = require('../lib/prisma');
const notifications = require('./notification.service');

const HOLD_MINUTES = 10;
const ACTIVE_APPOINTMENT_STATUSES = ['Pending', 'Confirmed', 'Rescheduled'];

class BookingServiceError extends Error {
  constructor(message, status = 400, code = 'BAD_REQUEST', details) {
    super(message);
    this.name = 'BookingServiceError';
    this.status = status;
    this.code = code;

    if (details !== undefined) {
      this.details = details;
    }
  }
}

function validatePositiveId(value, fieldName) {
  if (!Number.isInteger(value) || value <= 0) {
    throw new BookingServiceError(`${fieldName} must be a positive integer.`);
  }

  return value;
}

function validateReason(reason) {
  if (reason === undefined || reason === null || reason === '') {
    return null;
  }

  if (typeof reason !== 'string') {
    throw new BookingServiceError('reason must be a string.');
  }

  const trimmed = reason.trim();

  if (trimmed.length > 500) {
    throw new BookingServiceError('reason must not exceed 500 characters.');
  }

  return trimmed || null;
}

function createBookingReference() {
  return `CC-APT-${crypto.randomBytes(6).toString('hex').toUpperCase()}`;
}

function getHoldCutoff(now = new Date()) {
  return new Date(now.getTime() - HOLD_MINUTES * 60 * 1000);
}

function isSlotAllocationUniqueConstraintError(error) {
  if (!error || error.code !== 'P2002') {
    return false;
  }

  const target = error.meta?.target;

  if (Array.isArray(target)) {
    return target.includes('timeSlotId');
  }

  if (typeof target === 'string') {
    return target.includes('timeSlotId');
  }

  return false;
}

/**
 * CC-92: takes a shared lock (FOR SHARE) on the doctor, clinic and service rows used
 * by a booking, and returns whether each one is still active.
 *
 * Why: the administrator's deactivation (CC-45, CC-46, CC-55) locks the same row with
 * FOR UPDATE and then counts the future appointments. With these shared locks the two
 * transactions cannot overlap: either the booking commits first and the deactivation
 * finds it, or the deactivation commits first and the booking sees isActive = false.
 *
 * The active flags come from the locking SELECT itself. A plain Prisma read later in
 * this transaction could still return the old value, because MySQL's REPEATABLE READ
 * keeps showing the snapshot taken at the transaction's first ordinary read.
 *
 * Always the same order (doctor, clinic, service) so two bookings never deadlock.
 * Many bookings can hold FOR SHARE on the same row at once, so bookings do not block
 * each other; only a deactivation waits for them.
 */
async function lockBookingRows(tx, { doctorId, clinicId, serviceId, timeSlotId }) {
  const [doctor] = await tx.$queryRaw`
    SELECT id, isActive FROM Doctor WHERE id = ${doctorId} FOR SHARE
  `;
  const [clinic] = await tx.$queryRaw`
    SELECT id, isActive FROM Clinic WHERE id = ${clinicId} FOR SHARE
  `;
  const [service] = await tx.$queryRaw`
    SELECT id, isActive FROM Service WHERE id = ${serviceId} FOR SHARE
  `;
  // The new slot too: a schedule change, a block or a removal may have switched it off while
  // this booking waited. Locked last, after the doctor, as those changes do.
  const [slot] = timeSlotId
    ? await tx.$queryRaw`
        SELECT id, isActive FROM TimeSlot WHERE id = ${timeSlotId} FOR SHARE
      `
    : [];

  // MySQL returns a BOOLEAN column as 1 or 0 in a raw query; Boolean() handles both.
  return {
    doctorActive: Boolean(doctor?.isActive),
    clinicActive: Boolean(clinic?.isActive),
    slotActive: Boolean(slot?.isActive),
    serviceActive: Boolean(service?.isActive),
  };
}

function buildAppointmentInclude() {
  return {
    lastTimeSlot: {
      include: {
        session: {
          include: {
            doctor: {
              include: {
                user: {
                  select: {
                    id: true,
                    fullName: true,
                  },
                },
                specialisation: true,
              },
            },
            clinic: true,
          },
        },
      },
    },
    service: true,
    consultationType: true,
    activeAllocation: true,
  };
}

/**
 * Expires one Pending appointment if its ten-minute hold has elapsed.
 *
 * The conditional update prevents this operation from cancelling an
 * appointment that another transaction has already confirmed.
 */
async function expireAppointmentHold(tx, appointment, cutoff, now) {
  const update = await tx.appointment.updateMany({
    where: {
      id: appointment.id,
      status: 'Pending',
      createdAt: { lte: cutoff },
    },
    data: {
      status: 'Cancelled',
      cancelledAt: now,
      cancellationSource: 'SYSTEM',
      cancellationReason: 'The ten-minute booking hold expired.',
    },
  });

  if (update.count !== 1) {
    return false;
  }

  await tx.slotAllocation.deleteMany({
    where: {
      appointmentId: appointment.id,
    },
  });

  await tx.appointmentStatusHistory.create({
    data: {
      appointmentId: appointment.id,
      previousStatus: 'Pending',
      newStatus: 'Cancelled',
      previousTimeSlotId: appointment.timeSlotId,
      newTimeSlotId: appointment.timeSlotId,
      reason: 'The ten-minute booking hold expired.',
    },
  });

  return true;
}

/**
 * Releases an expired allocation for a particular slot.
 *
 * This is important because a patient may try to book a slot before the
 * scheduled one-minute expiry job has processed the previous hold.
 */
async function expireExpiredHoldForSlot(tx, timeSlotId, cutoff, now) {
  const allocation = await tx.slotAllocation.findUnique({
    where: { timeSlotId },
    include: {
      appointment: {
        select: {
          id: true,
          timeSlotId: true,
          status: true,
          createdAt: true,
        },
      },
    },
  });

  if (!allocation) {
    return;
  }

  const appointment = allocation.appointment;

  if (appointment.status !== 'Pending' || appointment.createdAt > cutoff) {
    return;
  }

  await expireAppointmentHold(tx, appointment, cutoff, now);
}

/**
 * Expires this patient's older holds before checking for overlapping
 * appointments. The patient row is locked by the calling transaction.
 */
async function expireExpiredPatientHolds(tx, patientId, cutoff, now) {
  const expiredAppointments = await tx.appointment.findMany({
    where: {
      patientId,
      status: 'Pending',
      createdAt: { lte: cutoff },
    },
    select: {
      id: true,
      timeSlotId: true,
      createdAt: true,
    },
  });

  let expiredCount = 0;

  for (const appointment of expiredAppointments) {
    const expired = await expireAppointmentHold(tx, appointment, cutoff, now);

    if (expired) {
      expiredCount += 1;
    }
  }

  return expiredCount;
}

/**
 * staff (CC-54): { clinicIds, ip } when a receptionist books for a registered patient
 * (FR-REC-04). The same checks run, with three differences: userId is the receptionist,
 * the slot must be at one of their clinics, and there is no ten-minute hold: the
 * appointment is Confirmed at once, because the patient is on the phone or at the desk.
 * The patient and doctor are notified and the receptionist's action is audited (FR-REC-15).
 */
async function createPendingBooking({
  patientId,
  userId,
  timeSlotId,
  serviceId,
  consultationTypeId,
  reason,
  staff,
}) {
  validatePositiveId(patientId, 'patientId');
  validatePositiveId(userId, 'userId');
  validatePositiveId(timeSlotId, 'timeSlotId');
  validatePositiveId(serviceId, 'serviceId');
  validatePositiveId(consultationTypeId, 'consultationTypeId');

  const cleanReason = validateReason(reason);
  const now = new Date();
  const holdCutoff = getHoldCutoff(now);

  try {
    const booked = await prisma.$transaction(async (tx) => {
      // Serialise booking attempts made by the same patient. This protects
      // against simultaneous requests for overlapping, different time slots.
      await tx.$queryRaw`
        SELECT id
        FROM Patient
        WHERE id = ${patientId}
        FOR UPDATE
      `;

      const patient = await tx.patient.findUnique({
        where: { id: patientId },
        include: {
          user: {
            select: {
              id: true,
              isActive: true,
              emailVerifiedAt: true,
            },
          },
        },
      });

      if (!patient || (!staff && patient.userId !== userId) || !patient.user.isActive) {
        throw new BookingServiceError(
          'A valid patient profile is required to book an appointment.',
          403,
          'PATIENT_PROFILE_REQUIRED',
        );
      }

      // A walk-in patient booked by reception has not set up the account yet (FR-REC-06).
      if (!staff && !patient.user.emailVerifiedAt) {
        throw new BookingServiceError(
          'Please verify your email address before booking an appointment.',
          403,
          'EMAIL_NOT_VERIFIED',
        );
      }

      const slot = await tx.timeSlot.findUnique({
        where: { id: timeSlotId },
        include: {
          activeAllocation: true,
          session: {
            include: {
              doctor: {
                include: {
                  user: {
                    select: {
                      id: true,
                      isActive: true,
                    },
                  },
                },
              },
              clinic: true,
            },
          },
        },
      });

      if (!slot || !slot.isActive || !slot.session.isActive) {
        throw new BookingServiceError(
          'The selected time slot is not available.',
          409,
          'SLOT_NOT_AVAILABLE',
        );
      }

      // CC-54: reception books only at its own clinics (FR-RBAC-08).
      if (staff && !staff.clinicIds.includes(slot.session.clinicId)) {
        throw new BookingServiceError(
          'The selected time slot is not available.',
          409,
          'SLOT_NOT_AVAILABLE',
        );
      }

      if (slot.startsAt <= now) {
        throw new BookingServiceError(
          'Appointments cannot be booked for a past time slot.',
          400,
          'PAST_SLOT',
        );
      }

      // A time slot must fit entirely within its doctor's session.
      if (
        slot.startsAt < slot.session.startsAt ||
        slot.endsAt > slot.session.endsAt ||
        slot.endsAt <= slot.startsAt
      ) {
        throw new BookingServiceError(
          "The selected time slot is outside the doctor's session.",
          409,
          'SLOT_OUTSIDE_SESSION',
        );
      }

      const { doctor, clinic } = slot.session;

      // CC-92: lock the doctor, clinic and service rows before the active checks, and
      // use the flags from the lock, not from the slot read above.
      const locked = await lockBookingRows(tx, {
        doctorId: doctor.id,
        clinicId: clinic.id,
        serviceId,
        timeSlotId,
      });

      if (!locked.doctorActive || !doctor.isActive || !doctor.user.isActive) {
        throw new BookingServiceError(
          'The selected doctor is not currently available.',
          409,
          'DOCTOR_NOT_AVAILABLE',
        );
      }

      if (!locked.clinicActive || !clinic.isActive) {
        throw new BookingServiceError(
          'The selected clinic is not currently available.',
          409,
          'CLINIC_NOT_AVAILABLE',
        );
      }

      if (!locked.slotActive) {
        throw new BookingServiceError(
          'The selected time slot is not available.',
          409,
          'SLOT_NOT_AVAILABLE',
        );
      }

      const [doctorService, doctorConsultationType, service, consultationType] = await Promise.all([
        tx.doctorService.findUnique({
          where: {
            doctorId_serviceId: {
              doctorId: doctor.id,
              serviceId,
            },
          },
        }),
        tx.doctorConsultationType.findUnique({
          where: {
            doctorId_consultationTypeId: {
              doctorId: doctor.id,
              consultationTypeId,
            },
          },
        }),
        tx.service.findUnique({
          where: { id: serviceId },
        }),
        tx.consultationType.findUnique({
          where: { id: consultationTypeId },
        }),
      ]);

      if (
        !service ||
        !locked.serviceActive ||
        !service.isActive ||
        !doctorService ||
        service.specialisationId !== doctor.specialisationId
      ) {
        throw new BookingServiceError(
          'The selected service is not available from this doctor.',
          409,
          'SERVICE_NOT_AVAILABLE',
        );
      }

      if (!consultationType || !consultationType.isActive || !doctorConsultationType) {
        throw new BookingServiceError(
          'The selected consultation type is not available from this doctor.',
          409,
          'CONSULTATION_TYPE_NOT_AVAILABLE',
        );
      }

      const availabilityBlock = await tx.availabilityBlock.findFirst({
        where: {
          doctorId: doctor.id,
          AND: [
            {
              OR: [{ clinicId: null }, { clinicId: clinic.id }],
            },
            {
              startsAt: { lt: slot.endsAt },
              endsAt: { gt: slot.startsAt },
            },
          ],
        },
        select: { id: true },
      });

      if (availabilityBlock) {
        throw new BookingServiceError(
          'The selected time slot falls within a blocked period.',
          409,
          'SLOT_BLOCKED',
        );
      }

      // Release an expired hold belonging to any patient if it occupies
      // the requested slot and the scheduled expiry job has not run yet.
      await expireExpiredHoldForSlot(tx, timeSlotId, holdCutoff, now);

      // Also release this patient's other expired holds before checking
      // whether they have an overlapping active appointment.
      await expireExpiredPatientHolds(tx, patientId, holdCutoff, now);

      const overlappingAppointment = await tx.appointment.findFirst({
        where: {
          patientId,
          status: { in: ACTIVE_APPOINTMENT_STATUSES },
          OR: [
            { status: { not: 'Pending' } },
            {
              status: 'Pending',
              createdAt: { gt: holdCutoff },
            },
          ],
          lastTimeSlot: {
            is: {
              startsAt: { lt: slot.endsAt },
              endsAt: { gt: slot.startsAt },
            },
          },
        },
        select: {
          id: true,
          reference: true,
        },
      });

      if (overlappingAppointment) {
        throw new BookingServiceError(
          'You already have an appointment that overlaps this time slot.',
          409,
          'PATIENT_APPOINTMENT_OVERLAP',
        );
      }

      // Recheck the unique allocation after attempting to expire an old hold.
      const activeAllocation = await tx.slotAllocation.findUnique({
        where: { timeSlotId },
        select: { id: true },
      });

      if (activeAllocation) {
        throw new BookingServiceError(
          'This time slot has already been reserved.',
          409,
          'SLOT_TAKEN',
        );
      }

      const appointment = await tx.appointment.create({
        data: {
          reference: createBookingReference(),
          patientId,
          timeSlotId,
          serviceId,
          consultationTypeId,
          status: staff ? 'Confirmed' : 'Pending',
          ...(staff ? { confirmedAt: now } : {}),
          serviceNameSnapshot: service.name,
          feeSnapshot: doctor.consultationFee ?? 0,
          reason: cleanReason,
        },
      });

      await tx.slotAllocation.create({
        data: {
          appointmentId: appointment.id,
          timeSlotId,
        },
      });

      await tx.appointmentStatusHistory.create({
        data: {
          appointmentId: appointment.id,
          previousStatus: null,
          newStatus: staff ? 'Confirmed' : 'Pending',
          newTimeSlotId: timeSlotId,
          changedByUserId: userId,
          reason: staff
            ? 'Booked by reception for the patient.'
            : 'Appointment slot held for ten minutes.',
        },
      });

      if (staff) {
        await tx.auditLog.create({
          data: {
            userId,
            action: 'APPOINTMENT_BOOKED_BY_RECEPTION',
            recordType: 'Appointment',
            recordId: String(appointment.id),
            ipAddress: staff.ip || null,
          },
        });
        // FR-NOT-01 and FR-NOT-04, as for a patient's own confirmation.
        const [patientUser, doctorUser] = await Promise.all([
          tx.user.findUnique({
            where: { id: patient.userId },
            select: notifications.NOTIFY_USER_SELECT,
          }),
          tx.user.findUnique({
            where: { id: doctor.user.id },
            select: notifications.NOTIFY_USER_SELECT,
          }),
        ]);
        const what = notifications.describeAppointment({
          reference: appointment.reference,
          startsAt: slot.startsAt,
          doctorName: doctorUser.fullName,
          clinicName: clinic.name,
        });
        await notifications.notify(tx, {
          user: patientUser,
          appointmentId: appointment.id,
          type: 'BOOKING_CONFIRMED',
          title: 'Your ChronoCare appointment is confirmed',
          message: `The clinic reception booked your appointment ${what}.`,
        });
        await notifications.notify(tx, {
          user: doctorUser,
          appointmentId: appointment.id,
          type: 'BOOKING_CONFIRMED',
          title: 'New appointment booked with you',
          message: `Reception booked appointment ${appointment.reference} on ${notifications.when(
            slot.startsAt,
          )} at ${clinic.name}.`,
        });
      }

      return tx.appointment.findUnique({
        where: { id: appointment.id },
        include: buildAppointmentInclude(),
      });
    });
    if (staff) notifications.deliverSoon();
    return booked;
  } catch (error) {
    if (isSlotAllocationUniqueConstraintError(error)) {
      throw new BookingServiceError('This time slot has already been reserved.', 409, 'SLOT_TAKEN');
    }

    throw error;
  }
}

async function confirmBooking({ appointmentId, patientId, userId, reason }) {
  validatePositiveId(appointmentId, 'appointmentId');
  validatePositiveId(patientId, 'patientId');
  validatePositiveId(userId, 'userId');

  const cleanReason = validateReason(reason);
  const now = new Date();
  const holdCutoff = getHoldCutoff(now);

  const confirmed = await prisma.$transaction(async (tx) => {
    const existing = await tx.appointment.findFirst({
      where: {
        id: appointmentId,
        patientId,
      },
      include: {
        consultationType: {
          select: { name: true },
        },
        lastTimeSlot: {
          include: {
            session: {
              include: {
                clinic: {
                  select: { name: true },
                },
                doctor: {
                  include: {
                    user: {
                      select: notifications.NOTIFY_USER_SELECT,
                    },
                  },
                },
              },
            },
          },
        },
        patient: {
          include: {
            user: {
              select: notifications.NOTIFY_USER_SELECT,
            },
          },
        },
      },
    });

    // Check both the patient ID and the authenticated user relationship.
    // Return the same response for missing and non-owned appointments.
    if (!existing || existing.patient.user.id !== userId) {
      throw new BookingServiceError(
        'The requested appointment could not be found.',
        404,
        'APPOINTMENT_NOT_FOUND',
      );
    }

    // CC-92: a hold made just before a deactivation is not a "future appointment" for
    // the administrator's count (only Confirmed and Rescheduled are), so confirming it
    // must check again that the doctor, clinic and service are still active. The shared
    // locks stop a deactivation from committing between this check and the update.
    const locked = await lockBookingRows(tx, {
      doctorId: existing.lastTimeSlot.session.doctorId,
      clinicId: existing.lastTimeSlot.session.clinicId,
      serviceId: existing.serviceId,
    });

    if (!locked.doctorActive || !locked.clinicActive || !locked.serviceActive) {
      throw new BookingServiceError(
        'This doctor, clinic or service stopped taking bookings while you were booking. ' +
          'Please choose another time or doctor.',
        409,
        'BOOKING_NO_LONGER_AVAILABLE',
      );
    }

    // The conditional update is the decisive confirmation operation.
    // If expiry or another request wins the race, this update affects zero rows.
    const update = await tx.appointment.updateMany({
      where: {
        id: appointmentId,
        patientId,
        status: 'Pending',
        createdAt: { gt: holdCutoff },
      },
      data: {
        status: 'Confirmed',
        confirmedAt: now,
        ...(cleanReason !== null ? { reason: cleanReason } : {}),
      },
    });

    if (update.count !== 1) {
      throw new BookingServiceError(
        'The booking hold has expired or is no longer pending. Please select another time slot.',
        409,
        'HOLD_EXPIRED',
      );
    }

    await tx.appointmentStatusHistory.create({
      data: {
        appointmentId,
        previousStatus: 'Pending',
        newStatus: 'Confirmed',
        previousTimeSlotId: existing.timeSlotId,
        newTimeSlotId: existing.timeSlotId,
        changedByUserId: userId,
        reason: 'Patient confirmed the appointment.',
      },
    });

    // CC-53: in-app notifications and email copies for the patient (FR-NOT-01) and the
    // doctor (FR-NOT-04). Only the details FR-NOT-12 allows: no reason or service.
    const { session } = existing.lastTimeSlot;
    const what = notifications.describeAppointment({
      reference: existing.reference,
      startsAt: existing.lastTimeSlot.startsAt,
      doctorName: session.doctor.user.fullName,
      clinicName: session.clinic.name,
    });

    await notifications.notify(tx, {
      user: existing.patient.user,
      appointmentId,
      type: 'BOOKING_CONFIRMED',
      title: 'Your ChronoCare appointment is confirmed',
      message:
        `Your appointment ${what} is confirmed. ` +
        `Consultation type: ${existing.consultationType?.name ?? 'not given'}.`,
    });

    await notifications.notify(tx, {
      user: session.doctor.user,
      appointmentId,
      type: 'BOOKING_CONFIRMED',
      title: 'New appointment booked with you',
      message: `A patient booked appointment ${existing.reference} on ${notifications.when(
        existing.lastTimeSlot.startsAt,
      )} at ${session.clinic.name}.`,
    });

    return tx.appointment.findUnique({
      where: { id: appointmentId },
      include: buildAppointmentInclude(),
    });
  });

  // After the commit: send the email copies. A failed email never undoes the booking
  // (FR-NOT-10).
  notifications.deliverSoon();
  return confirmed;
}

async function expireHolds(now = new Date()) {
  const cutoff = getHoldCutoff(now);

  return prisma.$transaction(async (tx) => {
    const expiredAppointments = await tx.appointment.findMany({
      where: {
        status: 'Pending',
        createdAt: { lte: cutoff },
      },
      select: {
        id: true,
        timeSlotId: true,
        createdAt: true,
      },
    });

    let expiredCount = 0;

    for (const appointment of expiredAppointments) {
      const expired = await expireAppointmentHold(tx, appointment, cutoff, now);

      if (expired) {
        expiredCount += 1;
      }
    }

    return expiredCount;
  });
}

module.exports = {
  BookingServiceError,
  createPendingBooking,
  confirmBooking,
  expireHolds,
  HOLD_MINUTES,
  getHoldCutoff,
  expireExpiredHoldForSlot,
  isSlotAllocationUniqueConstraintError,
  lockBookingRows,
};
