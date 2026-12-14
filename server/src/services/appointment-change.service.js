// Reschedule and cancel an appointment (CC-48; UC-13, UC-14; CC-3 FR-RSC-01 to 07,
// FR-STAT-03, 04, 06; CC-9 O3; api.md 5.3 and 5.4).
//
// One service for every channel: the patient uses it now, and reception (CC-54) uses the
// same functions with its own scope (api.md 8: "no duplicate business operations").
//
// The rules, in plain words:
// - Only a Confirmed or Rescheduled appointment that has not started can change.
// - A patient cannot change it online inside 2 hours of the start (AS-18); the answer gives
//   the clinic's phone number instead (FR-RSC-06).
// - Rescheduling keeps the same doctor (FR-RSC-01) and runs the booking checks again
//   (FR-RSC-02: slot active and inside its session, not blocked, doctor, clinic and service
//   still active, no overlap with the patient's other appointments, slot free).
// - The new slot is secured BEFORE the old one is released, in one UPDATE of the slot
//   allocation row: the unique timeSlotId index refuses a taken slot, the transaction rolls
//   back, and the original appointment stays exactly as it was. When it works, the old slot
//   is free at once and the reference stays the same (FR-RSC-03, O3).
// - Cancelling records who cancelled and why, and frees the slot at once (FR-STAT-04,
//   FR-RSC-05).
// - The status history row, the audit row and the notification rows are saved in the same
//   transaction; emails go out after the commit (FR-RSC-07, FR-NOT-10).
// - Scope: a patient only reaches their own appointments; anything else answers 404.
const prisma = require('../lib/prisma');
const { httpError } = require('../lib/http-error');
const booking = require('./booking.service');
const notifications = require('./notification.service');

const CHANGEABLE = ['Confirmed', 'Rescheduled'];
const CHANGE_CUTOFF_HOURS = 2; // AS-18, FR-RSC-01, FR-RSC-04
const HOUR_MS = 60 * 60 * 1000;

const CANCELLED_BY = {
  PATIENT: { source: 'PATIENT', forPatient: 'you', forDoctor: 'the patient' },
  RECEPTIONIST: {
    source: 'RECEPTIONIST',
    forPatient: 'the clinic reception',
    forDoctor: 'the clinic reception',
  },
  ADMIN: {
    source: 'ADMIN',
    forPatient: 'a ChronoCare administrator',
    forDoctor: 'an administrator',
  },
};

const notFound = () => httpError(404, 'NOT_FOUND', 'Appointment not found.');
const conflict = (code, message) => httpError(409, code, message);

// Which appointments this person may change. Anything outside it answers 404.
function scopeOf(actor) {
  if (actor?.role === 'PATIENT' && actor.patientId) return { patientId: actor.patientId };
  if (actor?.role === 'RECEPTIONIST') {
    return {
      lastTimeSlot: { is: { session: { is: { clinicId: { in: actor.clinicIds || [] } } } } },
    };
  }
  if (actor?.role === 'ADMIN') return {};
  return null;
}

const APPOINTMENT_SELECT = {
  id: true,
  reference: true,
  status: true,
  patientId: true,
  timeSlotId: true,
  serviceId: true,
  consultationTypeId: true,
  patient: { select: { user: { select: notifications.NOTIFY_USER_SELECT } } },
  lastTimeSlot: {
    select: {
      startsAt: true,
      endsAt: true,
      session: {
        select: {
          doctorId: true,
          clinicId: true,
          clinic: { select: { name: true, phoneNumber: true } },
          doctor: { select: { user: { select: notifications.NOTIFY_USER_SELECT } } },
        },
      },
    },
  },
};

async function loadInScope(tx, actor, appointmentId) {
  const scope = scopeOf(actor);
  if (!scope) throw notFound();
  const a = await tx.appointment.findFirst({
    where: { id: appointmentId, ...scope },
    select: APPOINTMENT_SELECT,
  });
  if (!a) throw notFound();
  return a;
}

// The status, start time and 2-hour checks shared by reschedule and cancel.
function checkChangeable(a, actor, now) {
  if (!CHANGEABLE.includes(a.status)) {
    throw conflict(
      'APPOINTMENT_NOT_CHANGEABLE',
      `This appointment is ${a.status} and cannot be changed.`,
    );
  }
  const startsAt = a.lastTimeSlot.startsAt;
  if (startsAt <= now) {
    throw conflict('APPOINTMENT_STARTED', 'This appointment has already started.');
  }
  // FR-RSC-06: reception can still help by phone inside the 2 hours (FR-REC-07, 08).
  if (
    actor.role === 'PATIENT' &&
    startsAt.getTime() - now.getTime() < CHANGE_CUTOFF_HOURS * HOUR_MS
  ) {
    const { clinic } = a.lastTimeSlot.session;
    throw conflict(
      'TOO_LATE_TO_CHANGE',
      `Online changes close ${CHANGE_CUTOFF_HOURS} hours before the appointment. ` +
        `Please call ${clinic.name} on ${clinic.phoneNumber}.`,
    );
  }
}

function auditRow(tx, action, actor, ip, appointmentId) {
  return tx.auditLog.create({
    data: {
      userId: actor.userId,
      action,
      recordType: 'Appointment',
      recordId: String(appointmentId),
      ipAddress: ip || null,
    },
  });
}

function describe(a, startsAt, clinicName) {
  return notifications.describeAppointment({
    reference: a.reference,
    startsAt,
    doctorName: a.lastTimeSlot.session.doctor.user.fullName,
    clinicName,
  });
}

// CC-130: the end of the reschedule message, e.g. " at Colombo was moved from Fri, 4 Dec
// 2026 at 09:00 to Fri, 4 Dec 2026 at 11:00." The same doctor is kept (FR-RSC-01), but the
// clinic can change: then both clinics are named.
function movedText(a, slot) {
  const oldTime = notifications.when(a.lastTimeSlot.startsAt);
  const newTime = notifications.when(slot.startsAt);
  const oldClinic = a.lastTimeSlot.session.clinic.name;
  const newClinic = slot.session.clinic.name;
  if (oldClinic === newClinic) {
    return ` at ${newClinic} was moved from ${oldTime} to ${newTime}.`;
  }
  return ` was moved from ${oldClinic} on ${oldTime} to ${newClinic} on ${newTime}.`;
}

// The new slot, checked the way a booking is (FR-RSC-02). Returns the slot.
async function checkNewSlot(tx, { a, actor, newTimeSlotId, now }) {
  const slot = await tx.timeSlot.findUnique({
    where: { id: newTimeSlotId },
    select: {
      id: true,
      isActive: true,
      startsAt: true,
      endsAt: true,
      session: {
        select: {
          isActive: true,
          startsAt: true,
          endsAt: true,
          doctorId: true,
          clinicId: true,
          clinic: { select: { name: true } },
        },
      },
    },
  });

  if (!slot || !slot.isActive || !slot.session.isActive) {
    throw conflict('SLOT_NOT_AVAILABLE', 'The selected time slot is not available.');
  }
  if (slot.id === a.timeSlotId) {
    throw httpError(400, 'SAME_SLOT', 'Choose a different time from the current one.');
  }
  // FR-RSC-01: the same doctor only.
  if (slot.session.doctorId !== a.lastTimeSlot.session.doctorId) {
    throw conflict('DIFFERENT_DOCTOR', 'You can only move an appointment to the same doctor.');
  }
  // Reception can only move it to one of their own clinics (CC-54).
  if (actor.role === 'RECEPTIONIST' && !(actor.clinicIds || []).includes(slot.session.clinicId)) {
    throw conflict('SLOT_NOT_AVAILABLE', 'The selected time slot is not available.');
  }
  if (slot.startsAt <= now) {
    throw httpError(400, 'PAST_SLOT', 'Choose a time in the future.');
  }
  if (
    slot.startsAt < slot.session.startsAt ||
    slot.endsAt > slot.session.endsAt ||
    slot.endsAt <= slot.startsAt
  ) {
    throw conflict(
      'SLOT_OUTSIDE_SESSION',
      "The selected time slot is outside the doctor's session.",
    );
  }

  // CC-92: shared locks on the doctor, clinic and service rows; the flags come from the lock.
  const locked = await booking.lockBookingRows(tx, {
    doctorId: slot.session.doctorId,
    clinicId: slot.session.clinicId,
    serviceId: a.serviceId,
    timeSlotId: slot.id,
  });
  if (!locked.doctorActive) {
    throw conflict('DOCTOR_NOT_AVAILABLE', 'The doctor is not currently available.');
  }
  if (!locked.clinicActive) {
    throw conflict('CLINIC_NOT_AVAILABLE', 'The selected clinic is not currently available.');
  }
  if (!locked.slotActive) {
    throw conflict('SLOT_NOT_AVAILABLE', 'The selected time slot is not available.');
  }

  const [doctorService, doctorType, consultationType] = await Promise.all([
    tx.doctorService.findUnique({
      where: { doctorId_serviceId: { doctorId: slot.session.doctorId, serviceId: a.serviceId } },
      select: { doctorId: true },
    }),
    tx.doctorConsultationType.findUnique({
      where: {
        doctorId_consultationTypeId: {
          doctorId: slot.session.doctorId,
          consultationTypeId: a.consultationTypeId,
        },
      },
      select: { doctorId: true },
    }),
    tx.consultationType.findUnique({
      where: { id: a.consultationTypeId },
      select: { isActive: true },
    }),
  ]);
  if (!locked.serviceActive || !doctorService) {
    throw conflict('SERVICE_NOT_AVAILABLE', 'This service is no longer offered by this doctor.');
  }
  if (!doctorType || !consultationType?.isActive) {
    throw conflict(
      'CONSULTATION_TYPE_NOT_AVAILABLE',
      'This consultation type is no longer offered by this doctor.',
    );
  }

  const block = await tx.availabilityBlock.findFirst({
    where: {
      doctorId: slot.session.doctorId,
      AND: [
        { OR: [{ clinicId: null }, { clinicId: slot.session.clinicId }] },
        { startsAt: { lt: slot.endsAt }, endsAt: { gt: slot.startsAt } },
      ],
    },
    select: { id: true },
  });
  if (block) {
    throw conflict('SLOT_BLOCKED', 'The selected time slot falls within a blocked period.');
  }
  return slot;
}

// PATCH /api/appointments/:appointmentId/reschedule
async function reschedule({ actor, ip, appointmentId, newTimeSlotId, reason }, now = new Date()) {
  // The patient row is locked first, as in a new booking, so this cannot overlap with the
  // same patient's booking or another reschedule (FR-BOOK-07 overlap check).
  const scope = scopeOf(actor);
  if (!scope) throw notFound();
  const owner = await prisma.appointment.findFirst({
    where: { id: appointmentId, ...scope },
    select: { patientId: true },
  });
  if (!owner) throw notFound();
  const holdCutoff = booking.getHoldCutoff(now);

  let result;
  try {
    result = await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM Patient WHERE id = ${owner.patientId} FOR UPDATE`;
      await tx.$queryRaw`SELECT id FROM Appointment WHERE id = ${appointmentId} FOR UPDATE`;

      const a = await loadInScope(tx, actor, appointmentId);
      checkChangeable(a, actor, now);
      const slot = await checkNewSlot(tx, { a, actor, newTimeSlotId, now });

      // A finished ten-minute hold on the new slot is released first (as in booking).
      await booking.expireExpiredHoldForSlot(tx, slot.id, holdCutoff, now);

      const overlap = await tx.appointment.findFirst({
        where: {
          id: { not: a.id },
          patientId: a.patientId,
          OR: [
            { status: { in: CHANGEABLE } },
            { status: 'Pending', createdAt: { gt: holdCutoff } },
          ],
          lastTimeSlot: {
            is: { startsAt: { lt: slot.endsAt }, endsAt: { gt: slot.startsAt } },
          },
        },
        select: { id: true },
      });
      if (overlap) {
        throw conflict(
          'PATIENT_APPOINTMENT_OVERLAP',
          'The patient already has another appointment at that time.',
        );
      }

      const taken = await tx.slotAllocation.findUnique({
        where: { timeSlotId: slot.id },
        select: { id: true },
      });
      if (taken) throw conflict('SLOT_TAKEN', 'This time slot has already been reserved.');

      // Secure the new slot and release the old one in ONE statement (FR-RSC-02, 03).
      // If another booking takes the slot at this moment, the unique index refuses it,
      // the transaction rolls back and the appointment keeps its original slot.
      const moved = await tx.slotAllocation.updateMany({
        where: { appointmentId: a.id },
        data: { timeSlotId: slot.id, allocatedAt: now },
      });
      if (moved.count !== 1) {
        await tx.slotAllocation.create({ data: { appointmentId: a.id, timeSlotId: slot.id } });
      }

      await tx.appointment.update({
        where: { id: a.id },
        data: { status: 'Rescheduled', timeSlotId: slot.id },
      });
      await tx.appointmentStatusHistory.create({
        data: {
          appointmentId: a.id,
          previousStatus: a.status,
          newStatus: 'Rescheduled',
          previousTimeSlotId: a.timeSlotId,
          newTimeSlotId: slot.id,
          changedByUserId: actor.userId,
          reason: reason || null,
        },
      });
      await auditRow(tx, 'APPOINTMENT_RESCHEDULED', actor, ip, a.id);

      // FR-NOT-02: old and new date and time. FR-NOT-04: the doctor too.
      // CC-130: what the appointment is comes first, then "from <old> to <new>".
      // The email copy uses the same text (notification.service.js).
      const movedEnd = movedText(a, slot);
      await notifications.notify(tx, {
        user: a.patient.user,
        appointmentId: a.id,
        type: 'APPOINTMENT_RESCHEDULED',
        title: 'Your ChronoCare appointment was rescheduled',
        message: `Your appointment ${a.reference} with Dr ${a.lastTimeSlot.session.doctor.user.fullName}${movedEnd}`,
      });
      await notifications.notify(tx, {
        user: a.lastTimeSlot.session.doctor.user,
        appointmentId: a.id,
        type: 'APPOINTMENT_RESCHEDULED',
        title: 'An appointment with you was rescheduled',
        message: `Appointment ${a.reference}${movedEnd}`,
      });

      return {
        id: a.id,
        reference: a.reference,
        status: 'Rescheduled',
        startsAt: slot.startsAt,
        endsAt: slot.endsAt,
      };
    });
  } catch (err) {
    if (booking.isSlotAllocationUniqueConstraintError(err)) {
      throw conflict('SLOT_TAKEN', 'This time slot has just been taken. Please choose another.');
    }
    throw err;
  }

  notifications.deliverSoon();
  return result;
}

// POST /api/appointments/:appointmentId/cancel
async function cancel({ actor, ip, appointmentId, reason }, now = new Date()) {
  const who = CANCELLED_BY[actor?.role];
  if (!who) throw notFound();
  const cleanReason = reason?.trim() || null;
  // FR-REC-08: staff always say why; a patient may leave it out (FR-RSC-04).
  if (actor.role !== 'PATIENT' && !cleanReason) {
    throw httpError(400, 'VALIDATION_ERROR', 'Enter a reason for cancelling.', {
      reason: ['Enter a reason for cancelling.'],
    });
  }

  const result = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM Appointment WHERE id = ${appointmentId} FOR UPDATE`;
    const a = await loadInScope(tx, actor, appointmentId);
    checkChangeable(a, actor, now);

    await tx.appointment.update({
      where: { id: a.id },
      data: {
        status: 'Cancelled',
        cancelledAt: now,
        cancellationSource: who.source,
        cancelledByUserId: actor.userId,
        cancellationReason: cleanReason,
      },
    });
    // The slot is free for other patients straight away (FR-RSC-05, O3).
    await tx.slotAllocation.deleteMany({ where: { appointmentId: a.id } });
    await tx.appointmentStatusHistory.create({
      data: {
        appointmentId: a.id,
        previousStatus: a.status,
        newStatus: 'Cancelled',
        previousTimeSlotId: a.timeSlotId,
        changedByUserId: actor.userId,
        reason: cleanReason,
      },
    });
    await auditRow(tx, 'APPOINTMENT_CANCELLED', actor, ip, a.id);

    // FR-NOT-03: say who cancelled. The reason is not in the message: it may be medical.
    const what = describe(a, a.lastTimeSlot.startsAt, a.lastTimeSlot.session.clinic.name);
    await notifications.notify(tx, {
      user: a.patient.user,
      appointmentId: a.id,
      type: 'APPOINTMENT_CANCELLED',
      title: 'Your ChronoCare appointment was cancelled',
      message: `Your appointment ${what} was cancelled by ${who.forPatient}.`,
    });
    await notifications.notify(tx, {
      user: a.lastTimeSlot.session.doctor.user,
      appointmentId: a.id,
      type: 'APPOINTMENT_CANCELLED',
      title: 'An appointment with you was cancelled',
      message:
        `Appointment ${a.reference} on ${notifications.when(a.lastTimeSlot.startsAt)} at ` +
        `${a.lastTimeSlot.session.clinic.name} was cancelled by ${who.forDoctor}.`,
    });

    return { id: a.id, reference: a.reference, status: 'Cancelled' };
  });

  notifications.deliverSoon();
  return result;
}

module.exports = { CHANGE_CUTOFF_HOURS, CHANGEABLE, scopeOf, reschedule, cancel };
