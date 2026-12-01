'use strict';

const prisma = require('../lib/prisma');

const { parseDateOnly, parseColomboDateTime, getColomboWeekday } = require('../utils/colombo-time');

const {
  validateSessionRules,
  generateTimeSlots,
  intervalsOverlap,
  getDatesForWeekday,
} = require('../utils/availability-rules');

class AvailabilityServiceError extends Error {
  constructor(message, status = 400, code = 'BAD_REQUEST', details) {
    super(message);
    this.name = 'AvailabilityServiceError';
    this.status = status;
    this.code = code;

    if (details !== undefined) {
      this.details = details;
    }
  }
}

function validatePositiveId(value, fieldName) {
  if (!Number.isInteger(value) || value <= 0) {
    throw new AvailabilityServiceError(`${fieldName} must be a positive integer.`);
  }
}

function validateDateRange(from, to) {
  try {
    parseDateOnly(from);
    parseDateOnly(to);
  } catch (error) {
    throw new AvailabilityServiceError(error.message);
  }

  if (from > to) {
    throw new AvailabilityServiceError('The start date must not be after the end date.');
  }
}

function buildSessionDates(date, startTime, endTime) {
  try {
    return {
      startsAt: parseColomboDateTime(date, startTime),
      endsAt: parseColomboDateTime(date, endTime),
    };
  } catch (error) {
    throw new AvailabilityServiceError(error.message);
  }
}

function validateWeekday(weekday) {
  if (!Number.isInteger(weekday) || weekday < 0 || weekday > 6) {
    throw new AvailabilityServiceError(
      'Weekday must be an integer from 0 (Sunday) to 6 (Saturday).',
    );
  }
}

// MySQL's default REPEATABLE READ keeps showing the data as it was at the transaction's first
// ordinary read, even after waiting for a lock. A booking saved during that wait would be
// missed, so every read here must see what is saved now (CC-107).
const FRESH_READS = { isolationLevel: 'ReadCommitted' };

// Changes to one doctor's availability happen one after the other (CC-107). Without this
// lock, changes sent at the same moment could not see each other.
function lockDoctor(tx, doctorId) {
  return tx.$queryRaw`SELECT id FROM \`Doctor\` WHERE id = ${doctorId} FOR UPDATE`;
}

async function validateDoctorAndClinic(tx, doctorId, clinicId) {
  const doctor = await tx.doctor.findUnique({
    where: { id: doctorId },
    select: {
      id: true,
      isActive: true,
    },
  });

  if (!doctor || !doctor.isActive) {
    throw new AvailabilityServiceError(
      'The doctor does not exist or is inactive.',
      404,
      'DOCTOR_NOT_AVAILABLE',
    );
  }

  const clinic = await tx.clinic.findUnique({
    where: { id: clinicId },
    select: {
      id: true,
      isActive: true,
    },
  });

  if (!clinic || !clinic.isActive) {
    throw new AvailabilityServiceError(
      'The clinic does not exist or is inactive.',
      404,
      'CLINIC_NOT_AVAILABLE',
    );
  }

  const doctorClinic = await tx.doctorClinic.findUnique({
    where: {
      doctorId_clinicId: {
        doctorId,
        clinicId,
      },
    },
    select: { id: true },
  });

  if (!doctorClinic) {
    throw new AvailabilityServiceError(
      'The doctor is not assigned to this clinic.',
      403,
      'DOCTOR_CLINIC_ASSIGNMENT_REQUIRED',
    );
  }
}

async function validateNoSessionOverlap(tx, session) {
  const overlappingSession = await tx.session.findFirst({
    where: {
      doctorId: session.doctorId,
      isActive: true,
      startsAt: { lt: session.endsAt },
      endsAt: { gt: session.startsAt },
    },
    select: {
      id: true,
      clinicId: true,
      startsAt: true,
      endsAt: true,
    },
  });

  if (overlappingSession && intervalsOverlap(session, overlappingSession)) {
    throw new AvailabilityServiceError(
      'The doctor already has an overlapping session.',
      409,
      'SESSION_OVERLAP',
      {
        conflictingSessionId: overlappingSession.id,
        conflictingClinicId: overlappingSession.clinicId,
      },
    );
  }
}

async function createSession({ doctorId, clinicId, date, startsAt, endsAt, slotLength }) {
  validatePositiveId(doctorId, 'Doctor ID');
  validatePositiveId(clinicId, 'Clinic ID');

  if (typeof date !== 'string') {
    throw new AvailabilityServiceError('Session date must use YYYY-MM-DD format.');
  }

  const sessionDates = buildSessionDates(date, startsAt, endsAt);

  const session = {
    doctorId,
    clinicId,
    ...sessionDates,
    slotLength,
  };

  const weekday = getColomboWeekday(session.startsAt);

  return prisma.$transaction(async (tx) => {
    await validateDoctorAndClinic(tx, doctorId, clinicId);

    const openingHour = await tx.clinicOpeningHour.findUnique({
      where: {
        clinicId_weekday: {
          clinicId,
          weekday,
        },
      },
    });

    const validationErrors = validateSessionRules(session, openingHour);

    if (validationErrors.length > 0) {
      throw new AvailabilityServiceError(
        'The session does not satisfy the scheduling rules.',
        400,
        'INVALID_SESSION',
        validationErrors,
      );
    }

    await validateNoSessionOverlap(tx, session);

    const generatedSlots = generateTimeSlots(session);

    const createdSession = await tx.session.create({
      data: {
        doctorId,
        clinicId,
        startsAt: session.startsAt,
        endsAt: session.endsAt,
        slotLength,
        isActive: true,
      },
    });

    await tx.timeSlot.createMany({
      data: generatedSlots.map((slot) => ({
        sessionId: createdSession.id,
        startsAt: slot.startsAt,
        endsAt: slot.endsAt,
        isActive: true,
      })),
    });

    return tx.session.findUnique({
      where: { id: createdSession.id },
      include: {
        timeSlots: {
          orderBy: { startsAt: 'asc' },
          select: {
            id: true,
            startsAt: true,
            endsAt: true,
            isActive: true,
          },
        },
      },
    });
  });
}

async function listDoctorSessions({ doctorId, from, to, clinicId }) {
  validatePositiveId(doctorId, 'Doctor ID');

  if (clinicId !== undefined) {
    validatePositiveId(clinicId, 'Clinic ID');
  }

  validateDateRange(from, to);

  const startOfRange = parseColomboDateTime(from, '00:00');

  const dayAfterEnd = new Date(parseColomboDateTime(to, '00:00').getTime() + 24 * 60 * 60 * 1000);

  const where = {
    doctorId,
    startsAt: {
      gte: startOfRange,
      lt: dayAfterEnd,
    },
  };

  if (clinicId !== undefined) {
    where.clinicId = clinicId;
  }

  return prisma.session.findMany({
    where,
    orderBy: {
      startsAt: 'asc',
    },
    include: {
      timeSlots: {
        orderBy: {
          startsAt: 'asc',
        },
        select: {
          id: true,
          startsAt: true,
          endsAt: true,
          isActive: true,
        },
      },
    },
  });
}

async function createScheduleTemplate({
  doctorId,
  clinicId,
  weekday,
  startsAt,
  endsAt,
  slotLength,
  validFrom,
  validUntil,
}) {
  validatePositiveId(doctorId, 'Doctor ID');
  validatePositiveId(clinicId, 'Clinic ID');
  validateWeekday(weekday);
  validateDateRange(validFrom, validUntil);

  let matchingDates;

  try {
    matchingDates = getDatesForWeekday(validFrom, validUntil, weekday);
  } catch (error) {
    throw new AvailabilityServiceError(error.message);
  }

  if (matchingDates.length === 0) {
    throw new AvailabilityServiceError('The selected date range contains no matching weekday.');
  }

  let templateStart;
  let templateEnd;

  try {
    templateStart = parseDateOnly(validFrom);
    templateEnd = parseDateOnly(validUntil);
  } catch (error) {
    throw new AvailabilityServiceError(error.message);
  }

  return prisma.$transaction(async (tx) => {
    await lockDoctor(tx, doctorId);
    await validateDoctorAndClinic(tx, doctorId, clinicId);

    const openingHour = await tx.clinicOpeningHour.findUnique({
      where: {
        clinicId_weekday: {
          clinicId,
          weekday,
        },
      },
    });

    const now = new Date();
    const sessionsToCreate = [];

    for (const date of matchingDates) {
      const sessionDates = buildSessionDates(date, startsAt, endsAt);

      const session = {
        doctorId,
        clinicId,
        ...sessionDates,
        slotLength,
      };

      const validationErrors = validateSessionRules(session, openingHour);

      if (session.startsAt <= now) {
        validationErrors.push('A session must start in the future.');
      }

      if (validationErrors.length > 0) {
        throw new AvailabilityServiceError(
          `The recurring schedule is invalid for ${date}. ${validationErrors[0]}`,
          400,
          'INVALID_RECURRING_SESSION',
          {
            date,
            errors: validationErrors,
          },
        );
      }

      sessionsToCreate.push({
        date,
        session,
        slots: generateTimeSlots(session),
      });
    }

    for (const item of sessionsToCreate) {
      await validateNoSessionOverlap(tx, item.session);
    }

    const template = await tx.scheduleTemplate.create({
      data: {
        doctorId,
        clinicId,
        weekday,
        startsAt,
        endsAt,
        slotLength,
        validFrom: templateStart,
        validUntil: templateEnd,
        isActive: true,
      },
    });

    // Slots inside a blocked period are created but cannot be booked (FR-AVL-03).
    const blocks = await tx.availabilityBlock.findMany({
      where: {
        doctorId,
        OR: [{ clinicId: null }, { clinicId }],
      },
      select: { startsAt: true, endsAt: true },
    });

    const isBlocked = (slot) =>
      blocks.some((b) => b.startsAt < slot.endsAt && b.endsAt > slot.startsAt);

    const createdSessions = [];

    for (const item of sessionsToCreate) {
      const session = await tx.session.create({
        data: {
          doctorId,
          clinicId,
          scheduleTemplateId: template.id,
          startsAt: item.session.startsAt,
          endsAt: item.session.endsAt,
          slotLength,
          isActive: true,
        },
      });

      await tx.timeSlot.createMany({
        data: item.slots.map((slot) => ({
          sessionId: session.id,
          startsAt: slot.startsAt,
          endsAt: slot.endsAt,
          isActive: !isBlocked(slot),
        })),
      });

      createdSessions.push(session);
    }

    return {
      template,
      generatedSessionCount: createdSessions.length,
      sessions: createdSessions,
    };
  }, FRESH_READS);
}

async function listScheduleTemplates({ doctorId, clinicId, includeInactive = false }) {
  validatePositiveId(doctorId, 'Doctor ID');

  if (clinicId !== undefined) {
    validatePositiveId(clinicId, 'Clinic ID');
  }

  const where = {
    doctorId,
  };

  if (clinicId !== undefined) {
    where.clinicId = clinicId;
  }

  if (!includeInactive) {
    where.isActive = true;
  }

  return prisma.scheduleTemplate.findMany({
    where,
    orderBy: [{ weekday: 'asc' }, { startsAt: 'asc' }],
    include: {
      sessions: {
        orderBy: {
          startsAt: 'asc',
        },
        select: {
          id: true,
          startsAt: true,
          endsAt: true,
          isActive: true,
        },
      },
    },
  });
}

/**
 * Creates a doctor-wide or clinic-specific availability block.
 *
 * Input date and times are interpreted as Asia/Colombo time.
 * A block affects active time slots that overlap its interval.
 *
 * If any affected slot has an active allocation, the entire operation
 * is rejected before a block or slot update is written.
 */
async function createAvailabilityBlock({ doctorId, clinicId, date, startsAt, endsAt, reason }) {
  validatePositiveId(doctorId, 'Doctor ID');

  if (clinicId !== undefined && clinicId !== null) {
    validatePositiveId(clinicId, 'Clinic ID');
  }

  if (typeof date !== 'string') {
    throw new AvailabilityServiceError('Block date must use YYYY-MM-DD format.');
  }

  const blockDates = buildSessionDates(date, startsAt, endsAt);

  if (blockDates.endsAt <= blockDates.startsAt) {
    throw new AvailabilityServiceError('The block end time must be after the start time.');
  }

  if (
    reason !== undefined &&
    reason !== null &&
    (typeof reason !== 'string' || reason.length > 255)
  ) {
    throw new AvailabilityServiceError(
      'Block reason must be a string of no more than 255 characters.',
    );
  }

  const cleanReason = reason?.trim() || null;

  return prisma.$transaction(async (tx) => {
    await lockDoctor(tx, doctorId);

    const doctor = await tx.doctor.findUnique({
      where: { id: doctorId },
      select: {
        id: true,
        isActive: true,
      },
    });

    if (!doctor || !doctor.isActive) {
      throw new AvailabilityServiceError(
        'The doctor does not exist or is inactive.',
        404,
        'DOCTOR_NOT_AVAILABLE',
      );
    }

    if (clinicId !== undefined && clinicId !== null) {
      await validateDoctorAndClinic(tx, doctorId, clinicId);
    }

    const sessionWhere = {
      doctorId,
      isActive: true,
    };

    if (clinicId !== undefined && clinicId !== null) {
      sessionWhere.clinicId = clinicId;
    }

    // Lock the slots first, so a booking cannot take one between the check and the block.
    await tx.$queryRaw`
      SELECT t.id FROM \`TimeSlot\` t JOIN \`Session\` s ON s.id = t.sessionId
      WHERE s.doctorId = ${doctorId}
        AND t.startsAt < ${blockDates.endsAt} AND t.endsAt > ${blockDates.startsAt}
      FOR UPDATE
    `;

    const affectedSlots = await tx.timeSlot.findMany({
      where: {
        isActive: true,
        startsAt: { lt: blockDates.endsAt },
        endsAt: { gt: blockDates.startsAt },
        session: sessionWhere,
      },
      select: {
        id: true,
        startsAt: true,
        endsAt: true,
        activeAllocation: {
          select: {
            appointment: {
              select: {
                id: true,
                reference: true,
                status: true,
              },
            },
          },
        },
      },
      orderBy: {
        startsAt: 'asc',
      },
    });

    const affectedAppointments = affectedSlots
      .filter((slot) => slot.activeAllocation)
      .map((slot) => ({
        timeSlotId: slot.id,
        startsAt: slot.startsAt,
        endsAt: slot.endsAt,
        appointment: slot.activeAllocation.appointment,
      }));

    if (affectedAppointments.length > 0) {
      throw new AvailabilityServiceError(
        'The block cannot be created because one or more affected time slots have active bookings. Contact the clinic administrator to arrange those appointments.',
        409,
        'BOOKED_SLOTS_AFFECTED',
        {
          affectedAppointments,
          affectedAppointmentCount: affectedAppointments.length,
        },
      );
    }

    const block = await tx.availabilityBlock.create({
      data: {
        doctorId,
        clinicId: clinicId ?? null,
        startsAt: blockDates.startsAt,
        endsAt: blockDates.endsAt,
        reason: cleanReason,
      },
    });

    const freeSlotIds = affectedSlots.map((slot) => slot.id);

    let deactivatedSlotCount = 0;

    if (freeSlotIds.length > 0) {
      const updateResult = await tx.timeSlot.updateMany({
        where: {
          id: { in: freeSlotIds },
          isActive: true,
        },
        data: {
          isActive: false,
        },
      });

      deactivatedSlotCount = updateResult.count;
    }

    return {
      block,
      deactivatedSlotCount,
    };
  }, FRESH_READS);
}

async function listAvailabilityBlocks({ doctorId, from, to, clinicId }) {
  validatePositiveId(doctorId, 'Doctor ID');
  validateDateRange(from, to);

  if (clinicId !== undefined && clinicId !== null) {
    validatePositiveId(clinicId, 'Clinic ID');
  }

  const startOfRange = parseColomboDateTime(from, '00:00');

  const dayAfterEnd = new Date(parseColomboDateTime(to, '00:00').getTime() + 24 * 60 * 60 * 1000);

  const where = {
    doctorId,
    startsAt: {
      lt: dayAfterEnd,
    },
    endsAt: {
      gt: startOfRange,
    },
  };

  // A clinic calendar must include both clinic-specific and doctor-wide blocks.
  if (clinicId !== undefined && clinicId !== null) {
    where.OR = [{ clinicId }, { clinicId: null }];
  }

  return prisma.availabilityBlock.findMany({
    where,
    orderBy: {
      startsAt: 'asc',
    },
  });
}

module.exports = {
  createSession,
  listDoctorSessions,
  createScheduleTemplate,
  listScheduleTemplates,
  createAvailabilityBlock,
  listAvailabilityBlocks,
  AvailabilityServiceError,
};
