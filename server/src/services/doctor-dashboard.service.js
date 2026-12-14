'use strict';

const prisma = require('../lib/prisma');
const { parseDateOnly, parseColomboDateTime, formatColomboDate } = require('../utils/colombo-time');

const ACTIVE_STATUSES = ['Confirmed', 'Rescheduled'];
// A doctor may see a patient's details only through these appointments (security design 5.3).
const VIEWABLE_STATUSES = ['Confirmed', 'Rescheduled', 'Completed'];
const PREVIOUS_VISITS_SHOWN = 20;
const MAX_DATE_RANGE_DAYS = 31;
const DAY_IN_MILLISECONDS = 24 * 60 * 60 * 1000;

class DoctorDashboardError extends Error {
  constructor(message, status, code) {
    super(message);
    this.name = 'DoctorDashboardError';
    this.status = status;
    this.code = code;
  }
}

function validatePositiveId(value, fieldName) {
  const id = Number(value);

  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new DoctorDashboardError(`${fieldName} must be a positive integer.`, 400, 'INVALID_ID');
  }

  return id;
}

function addDays(dateString, days) {
  const date = parseDateOnly(dateString);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function getDateRange(from, to) {
  let startDate;
  let endDate;

  try {
    startDate = parseDateOnly(from);
    endDate = parseDateOnly(to);
  } catch {
    throw new DoctorDashboardError(
      'The date range must use valid YYYY-MM-DD dates.',
      400,
      'INVALID_DATE_RANGE',
    );
  }

  if (endDate < startDate) {
    throw new DoctorDashboardError(
      'The end date must be on or after the start date.',
      400,
      'INVALID_DATE_RANGE',
    );
  }

  const differenceInDays = (endDate.getTime() - startDate.getTime()) / DAY_IN_MILLISECONDS;

  if (differenceInDays >= MAX_DATE_RANGE_DAYS) {
    throw new DoctorDashboardError(
      `The date range cannot exceed ${MAX_DATE_RANGE_DAYS} days.`,
      400,
      'DATE_RANGE_TOO_LARGE',
    );
  }

  return {
    start: parseColomboDateTime(from, '00:00'),
    end: parseColomboDateTime(addDays(to, 1), '00:00'),
  };
}

function getWeekRange(today) {
  const date = parseDateOnly(today);
  const dayOfWeek = date.getUTCDay();
  const daysSinceMonday = (dayOfWeek + 6) % 7;
  const monday = addDays(today, -daysSinceMonday);

  return {
    start: parseColomboDateTime(monday, '00:00'),
    end: parseColomboDateTime(addDays(monday, 7), '00:00'),
  };
}

function mapAppointment(appointment) {
  const slot = appointment.lastTimeSlot;
  const session = slot.session;
  const clinic = session.clinic;

  return {
    id: appointment.id,
    reference: appointment.reference,
    status: appointment.status,
    serviceName: appointment.serviceNameSnapshot,
    consultationType: {
      id: appointment.consultationType.id,
      name: appointment.consultationType.name,
    },
    patient: {
      id: appointment.patient.id,
      name: appointment.patient.user.fullName,
    },
    timeSlot: {
      startsAt: slot.startsAt,
      endsAt: slot.endsAt,
    },
    clinic: {
      id: clinic.id,
      name: clinic.name,
      address: clinic.address,
      city: clinic.city,
    },
  };
}

// Select only the appointment and related fields needed by the dashboard.
// Patient contact details and the reason for visit are deliberately excluded.
const appointmentSelect = {
  id: true,
  reference: true,
  status: true,
  serviceNameSnapshot: true,
  consultationType: {
    select: {
      id: true,
      name: true,
    },
  },
  patient: {
    select: {
      id: true,
      user: {
        select: {
          fullName: true,
        },
      },
    },
  },
  lastTimeSlot: {
    select: {
      startsAt: true,
      endsAt: true,
      session: {
        select: {
          doctorId: true,
          clinic: {
            select: {
              id: true,
              name: true,
              address: true,
              city: true,
            },
          },
        },
      },
    },
  },
};

class DoctorDashboardService {
  constructor(database = prisma) {
    this.prisma = database;
  }

  async getDashboard({ doctorId, from, to, clinicId } = {}, now = new Date()) {
    const parsedDoctorId = validatePositiveId(doctorId, 'doctorId');

    const doctor = await this.prisma.doctor.findFirst({
      where: {
        id: parsedDoctorId,
        isActive: true,
        user: {
          is: {
            isActive: true,
          },
        },
      },
      select: {
        id: true,
      },
    });

    if (!doctor) {
      throw new DoctorDashboardError(
        'The doctor account is not available.',
        404,
        'DOCTOR_NOT_AVAILABLE',
      );
    }

    let parsedClinicId;

    if (clinicId !== undefined && clinicId !== '') {
      parsedClinicId = validatePositiveId(clinicId, 'clinicId');

      const clinicLink = await this.prisma.doctorClinic.findFirst({
        where: {
          doctorId: parsedDoctorId,
          clinicId: parsedClinicId,
          clinic: {
            is: {
              isActive: true,
            },
          },
        },
        select: {
          id: true,
        },
      });

      if (!clinicLink) {
        throw new DoctorDashboardError(
          'This clinic is not associated with the doctor.',
          404,
          'DOCTOR_CLINIC_NOT_AVAILABLE',
        );
      }
    }

    const today = formatColomboDate(now);
    const tomorrow = addDays(today, 1);
    const weekRange = getWeekRange(today);

    const selectedRange =
      from !== undefined || to !== undefined
        ? getDateRange(from || today, to || from || today)
        : {
            start: parseColomboDateTime(tomorrow, '00:00'),
            end: parseColomboDateTime(addDays(today, 8), '00:00'),
          };

    const todayStart = parseColomboDateTime(today, '00:00');
    const tomorrowStart = parseColomboDateTime(tomorrow, '00:00');

    // Build the ownership and optional date filters in one place so every
    // query is scoped to this doctor and, when supplied, their selected clinic.
    const buildAppointmentWhere = ({ statuses, startsAt } = {}) => ({
      // A booking must have been confirmed. This excludes unconfirmed
      // booking holds, including holds later expired as system-cancelled.
      confirmedAt: {
        not: null,
      },
      ...(statuses
        ? {
            status: {
              in: statuses,
            },
          }
        : {}),
      lastTimeSlot: {
        is: {
          ...(startsAt ? { startsAt } : {}),
          session: {
            is: {
              doctorId: parsedDoctorId,
              ...(parsedClinicId ? { clinicId: parsedClinicId } : {}),
            },
          },
        },
      },
    });

    const todayWhere = buildAppointmentWhere({
      startsAt: {
        gte: todayStart,
        lt: tomorrowStart,
      },
    });

    const upcomingWhere = buildAppointmentWhere({
      statuses: ACTIVE_STATUSES,
      startsAt: {
        gte: selectedRange.start,
        lt: selectedRange.end,
      },
    });

    const todayCountWhere = buildAppointmentWhere({
      statuses: ACTIVE_STATUSES,
      startsAt: {
        gte: todayStart,
        lt: tomorrowStart,
      },
    });

    const weekCountWhere = buildAppointmentWhere({
      statuses: ACTIVE_STATUSES,
      startsAt: {
        gte: weekRange.start,
        lt: weekRange.end,
      },
    });

    const [todayAppointments, upcomingAppointments, todayCount, weekCount] = await Promise.all([
      this.prisma.appointment.findMany({
        where: todayWhere,
        select: appointmentSelect,
        orderBy: {
          lastTimeSlot: {
            startsAt: 'asc',
          },
        },
      }),
      this.prisma.appointment.findMany({
        where: upcomingWhere,
        select: appointmentSelect,
        orderBy: {
          lastTimeSlot: {
            startsAt: 'asc',
          },
        },
      }),
      this.prisma.appointment.count({
        where: todayCountWhere,
      }),
      this.prisma.appointment.count({
        where: weekCountWhere,
      }),
    ]);

    return {
      date: today,
      counts: {
        today: todayCount,
        thisWeek: weekCount,
      },
      todayAppointments: todayAppointments.map(mapAppointment),
      upcomingAppointments: upcomingAppointments.map(mapAppointment),
      filters: {
        from: from || null,
        to: to || null,
        clinicId: parsedClinicId || null,
      },
    };
  }

  // One of the doctor's own appointments with the patient's permitted details (CC-106;
  // CC-3 FR-DOC-03, CC-2 FR-RBAC-07). Only Confirmed, Rescheduled or Completed
  // appointments give access (security design 5.3): Pending holds and Cancelled
  // appointments answer 404, like another doctor's appointment, so IDs are not confirmed.
  // Shown: name, contact number, reason for visit and earlier visits with this doctor
  // only. Never the email, NIC, address, date of birth or the note text.
  async getAppointment({ doctorId, appointmentId, actor, ip } = {}, now = new Date()) {
    const parsedDoctorId = validatePositiveId(doctorId, 'doctorId');
    const parsedAppointmentId = validatePositiveId(appointmentId, 'appointmentId');
    const userId = validatePositiveId(actor?.userId, 'userId');

    return this.prisma.$transaction(async (tx) => {
      const appointment = await tx.appointment.findFirst({
        where: {
          id: parsedAppointmentId,
          status: { in: VIEWABLE_STATUSES },
          lastTimeSlot: { is: { session: { is: { doctorId: parsedDoctorId } } } },
        },
        select: {
          ...appointmentSelect,
          reason: true,
          patient: {
            select: {
              id: true,
              mobileNumber: true,
              user: { select: { fullName: true } },
            },
          },
          consultationNote: { select: { id: true } },
        },
      });

      if (!appointment) {
        throw new DoctorDashboardError('Appointment not found.', 404, 'APPOINTMENT_NOT_FOUND');
      }

      const startsAt = appointment.lastTimeSlot.startsAt;
      const previous = await tx.appointment.findMany({
        where: {
          id: { not: appointment.id },
          patientId: appointment.patient.id,
          status: { in: VIEWABLE_STATUSES },
          lastTimeSlot: {
            is: { startsAt: { lt: startsAt }, session: { is: { doctorId: parsedDoctorId } } },
          },
        },
        select: {
          id: true,
          reference: true,
          status: true,
          lastTimeSlot: {
            select: { startsAt: true, session: { select: { clinic: { select: { name: true } } } } },
          },
        },
        orderBy: { lastTimeSlot: { startsAt: 'desc' } },
        take: PREVIOUS_VISITS_SHOWN,
      });

      // Staff viewing a patient record is audited in the same transaction (SEC-LOG-02).
      await tx.auditLog.create({
        data: {
          userId,
          action: 'PATIENT_RECORD_VIEWED',
          recordType: 'Patient',
          recordId: String(appointment.patient.id),
          ipAddress: ip || null,
        },
      });

      const base = mapAppointment(appointment);
      return {
        ...base,
        patient: {
          ...base.patient,
          mobileNumber: appointment.patient.mobileNumber,
        },
        reason: appointment.reason || null,
        previousAppointments: previous.map((p) => ({
          id: p.id,
          reference: p.reference,
          status: p.status,
          startsAt: p.lastTimeSlot.startsAt,
          clinicName: p.lastTimeSlot.session.clinic.name,
        })),
        hasNote: Boolean(appointment.consultationNote),
        canComplete: ACTIVE_STATUSES.includes(appointment.status) && startsAt <= now,
        canAddNote: appointment.status === 'Completed' && !appointment.consultationNote,
      };
    });
  }

  async completeAppointment({ doctorId, appointmentId, actor, ip } = {}, now = new Date()) {
    const parsedDoctorId = validatePositiveId(doctorId, 'doctorId');
    const parsedAppointmentId = validatePositiveId(appointmentId, 'appointmentId');
    const userId = validatePositiveId(actor?.userId, 'userId');

    return this.prisma.$transaction(async (tx) => {
      // Lock the appointment to prevent concurrent status changes.
      await tx.$queryRaw`
        SELECT id FROM \`Appointment\`
        WHERE id = ${parsedAppointmentId}
        FOR UPDATE
      `;

      // Only retrieve an appointment belonging to this authenticated doctor.
      const appointment = await tx.appointment.findFirst({
        where: {
          id: parsedAppointmentId,
          lastTimeSlot: {
            is: {
              session: {
                is: {
                  doctorId: parsedDoctorId,
                },
              },
            },
          },
        },
        select: {
          id: true,
          status: true,
          timeSlotId: true,
          lastTimeSlot: {
            select: {
              startsAt: true,
            },
          },
        },
      });

      if (!appointment) {
        throw new DoctorDashboardError('Appointment not found.', 404, 'APPOINTMENT_NOT_FOUND');
      }

      if (!ACTIVE_STATUSES.includes(appointment.status)) {
        throw new DoctorDashboardError(
          'This appointment cannot be marked as completed.',
          409,
          'APPOINTMENT_NOT_COMPLETABLE',
        );
      }

      if (appointment.lastTimeSlot.startsAt > now) {
        throw new DoctorDashboardError(
          'An appointment cannot be completed before its start time.',
          409,
          'APPOINTMENT_NOT_STARTED',
        );
      }

      await tx.appointment.update({
        where: {
          id: appointment.id,
        },
        data: {
          status: 'Completed',
        },
      });

      await tx.appointmentStatusHistory.create({
        data: {
          appointmentId: appointment.id,
          previousStatus: appointment.status,
          newStatus: 'Completed',
          previousTimeSlotId: appointment.timeSlotId,
          newTimeSlotId: appointment.timeSlotId,
          changedByUserId: userId,
          reason: 'Marked Completed by doctor.',
        },
      });

      await tx.auditLog.create({
        data: {
          userId,
          action: 'APPOINTMENT_COMPLETED_BY_DOCTOR',
          recordType: 'Appointment',
          recordId: String(appointment.id),
          ipAddress: ip || null,
        },
      });

      return {
        id: appointment.id,
        status: 'Completed',
      };
    });
  }
}

const doctorDashboardService = new DoctorDashboardService();

module.exports = {
  VIEWABLE_STATUSES,
  DoctorDashboardError,
  DoctorDashboardService,
  doctorDashboardService,
};
