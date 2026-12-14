'use strict';

const prisma = require('../lib/prisma');
const { parseDateOnly, parseColomboDateTime } = require('../utils/colombo-time');
const { literal } = require('../utils/like');

const MAX_DATE_RANGE_DAYS = 31;

class DoctorCatalogError extends Error {
  constructor(message, status, code) {
    super(message);
    this.name = 'DoctorCatalogError';
    this.status = status;
    this.code = code;
  }
}

function validatePositiveId(value, fieldName) {
  const id = Number(value);

  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new DoctorCatalogError(`${fieldName} must be a positive integer.`, 400, 'INVALID_ID');
  }

  return id;
}

function validateDateRange(from, to) {
  let startDate;
  let endDate;

  try {
    startDate = parseDateOnly(from);
    endDate = parseDateOnly(to);
  } catch (error) {
    throw new DoctorCatalogError(error.message, 400, 'INVALID_DATE_RANGE');
  }

  if (endDate < startDate) {
    throw new DoctorCatalogError(
      'The end date must be on or after the start date.',
      400,
      'INVALID_DATE_RANGE',
    );
  }

  const differenceInDays = (endDate.getTime() - startDate.getTime()) / (24 * 60 * 60 * 1000);

  if (differenceInDays >= MAX_DATE_RANGE_DAYS) {
    throw new DoctorCatalogError(
      `The availability search cannot exceed ${MAX_DATE_RANGE_DAYS} days.`,
      400,
      'DATE_RANGE_TOO_LARGE',
    );
  }

  const nextDay = new Date(endDate);
  nextDay.setUTCDate(nextDay.getUTCDate() + 1);

  return {
    start: parseColomboDateTime(from, '00:00'),
    end: parseColomboDateTime(nextDay.toISOString().slice(0, 10), '00:00'),
  };
}

function mapDoctor(doctor) {
  return {
    id: doctor.id,
    name: doctor.user.fullName,
    biography: doctor.biography,
    specialisation: {
      id: doctor.specialisation.id,
      name: doctor.specialisation.name,
    },
    clinics: doctor.clinics.map(({ clinic }) => ({
      id: clinic.id,
      name: clinic.name,
      address: clinic.address,
      city: clinic.city,
    })),
    services: doctor.services.map(({ service }) => ({
      id: service.id,
      name: service.name,
      description: service.description,
      usualDuration: service.usualDuration,
    })),
    consultationTypes: doctor.consultationTypes.map(({ consultationType }) => ({
      id: consultationType.id,
      name: consultationType.name,
      description: consultationType.description,
    })),
    fee: doctor.consultationFee === null ? null : Number(doctor.consultationFee),
  };
}

const doctorDetailsInclude = {
  user: {
    select: {
      fullName: true,
    },
  },
  specialisation: {
    select: {
      id: true,
      name: true,
    },
  },
  clinics: {
    where: {
      clinic: {
        is: {
          isActive: true,
        },
      },
    },
    select: {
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
  services: {
    where: {
      service: {
        is: {
          isActive: true,
        },
      },
    },
    select: {
      service: {
        select: {
          id: true,
          name: true,
          description: true,
          usualDuration: true,
        },
      },
    },
  },
  consultationTypes: {
    where: {
      consultationType: {
        is: {
          isActive: true,
        },
      },
    },
    select: {
      consultationType: {
        select: {
          id: true,
          name: true,
          description: true,
        },
      },
    },
  },
};

class DoctorCatalogService {
  constructor(database = prisma) {
    this.prisma = database;
  }

  async listDoctors({ search, specialisationId, clinicId } = {}) {
    const where = {
      isActive: true,
      user: {
        is: {
          isActive: true,
        },
      },
      specialisation: {
        is: {
          isActive: true,
        },
      },
    };

    if (specialisationId !== undefined && specialisationId !== '') {
      where.specialisationId = validatePositiveId(specialisationId, 'specialisationId');
    }

    if (clinicId !== undefined && clinicId !== '') {
      const parsedClinicId = validatePositiveId(clinicId, 'clinicId');

      where.clinics = {
        some: {
          clinicId: parsedClinicId,
          clinic: {
            is: {
              isActive: true,
            },
          },
        },
      };
    }

    if (search !== undefined && search !== '') {
      if (typeof search !== 'string' || search.trim().length > 100) {
        throw new DoctorCatalogError(
          'Search must be 100 characters or fewer.',
          400,
          'INVALID_SEARCH',
        );
      }

      const term = search.trim();

      if (term) {
        where.OR = [
          {
            user: {
              is: {
                fullName: {
                  contains: literal(term),
                },
              },
            },
          },
          {
            specialisation: {
              is: {
                name: {
                  contains: literal(term),
                },
              },
            },
          },
          {
            services: {
              some: {
                service: {
                  is: {
                    isActive: true,
                    name: {
                      contains: literal(term),
                    },
                  },
                },
              },
            },
          },
        ];
      }
    }

    const doctors = await this.prisma.doctor.findMany({
      where,
      include: doctorDetailsInclude,
      orderBy: {
        user: {
          fullName: 'asc',
        },
      },
    });

    return doctors.map(mapDoctor);
  }

  async getDoctorById(doctorId) {
    const id = validatePositiveId(doctorId, 'doctorId');

    const doctor = await this.prisma.doctor.findFirst({
      where: {
        id,
        isActive: true,
        user: {
          is: {
            isActive: true,
          },
        },
        specialisation: {
          is: {
            isActive: true,
          },
        },
      },
      include: doctorDetailsInclude,
    });

    if (!doctor) {
      throw new DoctorCatalogError(
        'This doctor is no longer available.',
        404,
        'DOCTOR_NOT_AVAILABLE',
      );
    }

    return mapDoctor(doctor);
  }

  async listAvailableSlots({ doctorId, from, to, clinicId } = {}) {
    const id = validatePositiveId(doctorId, 'doctorId');
    const range = validateDateRange(from, to);

    const doctor = await this.prisma.doctor.findFirst({
      where: {
        id,
        isActive: true,
        user: {
          is: {
            isActive: true,
          },
        },
        specialisation: {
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
      throw new DoctorCatalogError(
        'This doctor is no longer available.',
        404,
        'DOCTOR_NOT_AVAILABLE',
      );
    }

    let parsedClinicId;

    if (clinicId !== undefined && clinicId !== '') {
      parsedClinicId = validatePositiveId(clinicId, 'clinicId');

      const clinicLink = await this.prisma.doctorClinic.findFirst({
        where: {
          doctorId: id,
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
        throw new DoctorCatalogError(
          'This clinic is not available for the selected doctor.',
          404,
          'DOCTOR_CLINIC_NOT_AVAILABLE',
        );
      }
    }

    const now = new Date();

    const slotWhere = {
      isActive: true,
      startsAt: {
        gte: range.start,
        lt: range.end,
        gt: now,
      },
      session: {
        is: {
          doctorId: id,
          isActive: true,
          doctor: {
            is: {
              isActive: true,
              user: {
                is: {
                  isActive: true,
                },
              },
              specialisation: {
                is: {
                  isActive: true,
                },
              },
            },
          },
          clinic: {
            is: {
              isActive: true,
            },
          },
          ...(parsedClinicId ? { clinicId: parsedClinicId } : {}),
        },
      },
    };

    const [slots, blocks] = await Promise.all([
      this.prisma.timeSlot.findMany({
        where: slotWhere,
        include: {
          activeAllocation: {
            select: {
              id: true,
            },
          },
          session: {
            select: {
              id: true,
              clinic: {
                select: {
                  id: true,
                  name: true,
                  city: true,
                },
              },
            },
          },
        },
        orderBy: {
          startsAt: 'asc',
        },
      }),
      this.prisma.availabilityBlock.findMany({
        where: {
          doctorId: id,
          startsAt: {
            lt: range.end,
          },
          endsAt: {
            gt: range.start,
          },
          ...(parsedClinicId
            ? {
                OR: [{ clinicId: null }, { clinicId: parsedClinicId }],
              }
            : {}),
        },
        select: {
          clinicId: true,
          startsAt: true,
          endsAt: true,
        },
      }),
    ]);

    return slots
      .filter((slot) => {
        if (slot.activeAllocation) {
          return false;
        }

        const hasOverlappingBlock = blocks.some((block) => {
          const appliesToDoctor =
            block.clinicId === null || block.clinicId === slot.session.clinic.id;

          const overlaps = block.startsAt < slot.endsAt && block.endsAt > slot.startsAt;

          return appliesToDoctor && overlaps;
        });

        return !hasOverlappingBlock;
      })
      .map((slot) => ({
        id: slot.id,
        sessionId: slot.session.id,
        startsAt: slot.startsAt,
        endsAt: slot.endsAt,
        clinic: slot.session.clinic,
      }));
  }
}

const doctorCatalogService = new DoctorCatalogService();

module.exports = {
  DoctorCatalogError,
  DoctorCatalogService,
  doctorCatalogService,
};
