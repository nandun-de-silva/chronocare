'use strict';

const prisma = require('../lib/prisma');
const { parseDateOnly, parseColomboDateTime, formatColomboDate } = require('../utils/colombo-time');

const ACTIVE_STATUSES = ['Pending', 'Confirmed', 'Rescheduled'];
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
    reason: appointment.reason,
    serviceName: appointment.serviceNameSnapshot,
    consultationType: {
      id: appointment.consultationType.id,
      name: appointment.consultationType.name,
    },
    patient: {
      id: appointment.patient.id,
      name: appointment.patient.user.fullName,
      mobileNumber: appointment.patient.mobileNumber,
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

const appointmentInclude = {
  patient: {
    select: {
      id: true,
      mobileNumber: true,
      user: {
        select: {
          fullName: true,
        },
      },
    },
  },
  consultationType: {
    select: {
      id: true,
      name: true,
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

    const ownershipFilter = {
      lastTimeSlot: {
        is: {
          session: {
            is: {
              doctorId: parsedDoctorId,
              ...(parsedClinicId ? { clinicId: parsedClinicId } : {}),
            },
          },
        },
      },
    };

    const todayStart = parseColomboDateTime(today, '00:00');
    const tomorrowStart = parseColomboDateTime(tomorrow, '00:00');

    const todayWhere = {
      ...ownershipFilter,
      lastTimeSlot: {
        is: {
          session: {
            is: {
              doctorId: parsedDoctorId,
              ...(parsedClinicId ? { clinicId: parsedClinicId } : {}),
            },
          },
        },
      },
      // Include all appointment statuses for today so completed and
      // cancelled appointments remain distinguishable in the daily view.
      AND: [
        {
          lastTimeSlot: {
            is: {
              startsAt: {
                gte: todayStart,
                lt: tomorrowStart,
              },
            },
          },
        },
      ],
    };

    const upcomingWhere = {
      ...ownershipFilter,
      status: {
        in: ACTIVE_STATUSES,
      },
      lastTimeSlot: {
        is: {
          startsAt: {
            gte: selectedRange.start,
            lt: selectedRange.end,
          },
          session: {
            is: {
              doctorId: parsedDoctorId,
              ...(parsedClinicId ? { clinicId: parsedClinicId } : {}),
            },
          },
        },
      },
    };

    const countWhere = {
      ...ownershipFilter,
      status: {
        in: ACTIVE_STATUSES,
      },
    };

    const [todayAppointments, upcomingAppointments, todayCount, weekCount] = await Promise.all([
      this.prisma.appointment.findMany({
        where: todayWhere,
        include: appointmentInclude,
        orderBy: {
          lastTimeSlot: {
            startsAt: 'asc',
          },
        },
      }),
      this.prisma.appointment.findMany({
        where: upcomingWhere,
        include: appointmentInclude,
        orderBy: {
          lastTimeSlot: {
            startsAt: 'asc',
          },
        },
      }),
      this.prisma.appointment.count({
        where: {
          ...countWhere,
          lastTimeSlot: {
            is: {
              startsAt: {
                gte: todayStart,
                lt: tomorrowStart,
              },
              session: {
                is: {
                  doctorId: parsedDoctorId,
                  ...(parsedClinicId ? { clinicId: parsedClinicId } : {}),
                },
              },
            },
          },
        },
      }),
      this.prisma.appointment.count({
        where: {
          ...countWhere,
          lastTimeSlot: {
            is: {
              startsAt: {
                gte: weekRange.start,
                lt: weekRange.end,
              },
              session: {
                is: {
                  doctorId: parsedDoctorId,
                  ...(parsedClinicId ? { clinicId: parsedClinicId } : {}),
                },
              },
            },
          },
        },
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
}

const doctorDashboardService = new DoctorDashboardService();

module.exports = {
  DoctorDashboardError,
  DoctorDashboardService,
  doctorDashboardService,
};
