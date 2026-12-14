'use strict';

jest.mock('../src/lib/prisma', () => ({
  $transaction: jest.fn(),
  scheduleTemplate: {
    findMany: jest.fn(),
  },
}));

const prisma = require('../src/lib/prisma');
const availabilityService = require('../src/services/availability.service');

describe('Recurring availability templates', () => {
  let tx;
  let nextSessionId;

  const validTemplateInput = {
    doctorId: 1,
    clinicId: 10,
    weekday: 3,
    startsAt: '09:00',
    endsAt: '10:00',
    slotLength: 30,
    validFrom: '2026-11-11',
    validUntil: '2026-11-25',
  };

  // Only the date is fixed: the sessions below must be in the future.
  beforeAll(() => {
    jest.useFakeTimers({ now: new Date('2026-11-01T00:00:00.000Z'), advanceTimers: true });
  });
  afterAll(() => {
    jest.useRealTimers();
  });

  beforeEach(() => {
    jest.clearAllMocks();
    nextSessionId = 100;

    tx = {
      $queryRaw: jest.fn().mockResolvedValue([]),
      availabilityBlock: { findMany: jest.fn().mockResolvedValue([]) },
      doctor: {
        findUnique: jest.fn().mockResolvedValue({
          id: 1,
          isActive: true,
        }),
      },
      clinic: {
        findUnique: jest.fn().mockResolvedValue({
          id: 10,
          isActive: true,
        }),
      },
      doctorClinic: {
        findUnique: jest.fn().mockResolvedValue({
          id: 50,
        }),
      },
      clinicOpeningHour: {
        findUnique: jest.fn().mockResolvedValue({
          weekday: 3,
          opensAt: '08:00',
          closesAt: '17:00',
          isClosed: false,
        }),
      },
      scheduleTemplate: {
        create: jest.fn().mockResolvedValue({
          id: 75,
          doctorId: 1,
          clinicId: 10,
          weekday: 3,
        }),
      },
      session: {
        findFirst: jest.fn().mockResolvedValue(null),
        create: jest.fn().mockImplementation(({ data }) => ({
          id: nextSessionId++,
          ...data,
        })),
      },
      timeSlot: {
        createMany: jest.fn().mockResolvedValue({
          count: 2,
        }),
      },
    };

    prisma.$transaction.mockImplementation(async (callback) => callback(tx));
  });

  describe('createScheduleTemplate', () => {
    it('creates a weekly template and generates sessions for matching dates', async () => {
      const result = await availabilityService.createScheduleTemplate(validTemplateInput);

      expect(tx.scheduleTemplate.create).toHaveBeenCalledWith({
        data: {
          doctorId: 1,
          clinicId: 10,
          weekday: 3,
          startsAt: '09:00',
          endsAt: '10:00',
          slotLength: 30,
          validFrom: new Date('2026-11-11T00:00:00.000Z'),
          validUntil: new Date('2026-11-25T00:00:00.000Z'),
          isActive: true,
        },
      });

      // Wednesdays in the inclusive date range:
      // 11 November, 18 November and 25 November 2026.
      expect(tx.session.create).toHaveBeenCalledTimes(3);
      expect(tx.timeSlot.createMany).toHaveBeenCalledTimes(3);
      expect(tx.session.findFirst).toHaveBeenCalledTimes(3);

      const createdSessionCalls = tx.session.create.mock.calls;

      expect(createdSessionCalls[0][0].data).toMatchObject({
        doctorId: 1,
        clinicId: 10,
        scheduleTemplateId: 75,
        startsAt: new Date('2026-11-11T03:30:00.000Z'),
        endsAt: new Date('2026-11-11T04:30:00.000Z'),
        slotLength: 30,
        isActive: true,
      });

      expect(createdSessionCalls[1][0].data.startsAt).toEqual(new Date('2026-11-18T03:30:00.000Z'));

      expect(createdSessionCalls[2][0].data.startsAt).toEqual(new Date('2026-11-25T03:30:00.000Z'));

      expect(tx.timeSlot.createMany.mock.calls[0][0].data).toHaveLength(2);

      expect(result.generatedSessionCount).toBe(3);
      expect(result.sessions).toHaveLength(3);
      expect(result.template.id).toBe(75);
    });

    it('rejects an invalid weekday', async () => {
      await expect(
        availabilityService.createScheduleTemplate({
          ...validTemplateInput,
          weekday: 7,
        }),
      ).rejects.toMatchObject({
        name: 'AvailabilityServiceError',
        status: 400,
      });

      expect(prisma.$transaction).not.toHaveBeenCalled();
    });

    it('rejects a date range where the start is after the end', async () => {
      await expect(
        availabilityService.createScheduleTemplate({
          ...validTemplateInput,
          validFrom: '2026-11-25',
          validUntil: '2026-11-11',
        }),
      ).rejects.toMatchObject({
        name: 'AvailabilityServiceError',
        status: 400,
      });

      expect(prisma.$transaction).not.toHaveBeenCalled();
    });

    it('rejects a date range with no matching weekday', async () => {
      await expect(
        availabilityService.createScheduleTemplate({
          ...validTemplateInput,
          validFrom: '2026-11-12',
          validUntil: '2026-11-13',
        }),
      ).rejects.toMatchObject({
        name: 'AvailabilityServiceError',
        status: 400,
      });

      expect(prisma.$transaction).not.toHaveBeenCalled();
    });

    it('rejects a recurring schedule if one generated date overlaps an existing session', async () => {
      tx.session.findFirst.mockResolvedValueOnce(null).mockResolvedValueOnce({
        id: 999,
        clinicId: 20,
        startsAt: new Date('2026-11-18T03:45:00.000Z'),
        endsAt: new Date('2026-11-18T04:15:00.000Z'),
      });

      await expect(
        availabilityService.createScheduleTemplate(validTemplateInput),
      ).rejects.toMatchObject({
        status: 409,
        code: 'SESSION_OVERLAP',
        details: {
          conflictingSessionId: 999,
          conflictingClinicId: 20,
        },
      });

      expect(tx.scheduleTemplate.create).not.toHaveBeenCalled();
      expect(tx.session.create).not.toHaveBeenCalled();
      expect(tx.timeSlot.createMany).not.toHaveBeenCalled();
    });

    it('rejects a recurring schedule outside clinic opening hours', async () => {
      await expect(
        availabilityService.createScheduleTemplate({
          ...validTemplateInput,
          startsAt: '07:00',
          endsAt: '08:00',
        }),
      ).rejects.toMatchObject({
        status: 400,
        code: 'INVALID_RECURRING_SESSION',
      });

      expect(tx.scheduleTemplate.create).not.toHaveBeenCalled();
      expect(tx.session.create).not.toHaveBeenCalled();
    });

    it('rejects a recurring schedule when the doctor is not assigned to the clinic', async () => {
      tx.doctorClinic.findUnique.mockResolvedValue(null);

      await expect(
        availabilityService.createScheduleTemplate(validTemplateInput),
      ).rejects.toMatchObject({
        status: 403,
        code: 'DOCTOR_CLINIC_ASSIGNMENT_REQUIRED',
      });

      expect(tx.scheduleTemplate.create).not.toHaveBeenCalled();
    });
  });

  describe('listScheduleTemplates', () => {
    it('lists active templates for a doctor', async () => {
      const templates = [
        {
          id: 75,
          doctorId: 1,
          clinicId: 10,
          weekday: 3,
          sessions: [],
        },
      ];

      prisma.scheduleTemplate.findMany.mockResolvedValue(templates);

      const result = await availabilityService.listScheduleTemplates({
        doctorId: 1,
      });

      expect(prisma.scheduleTemplate.findMany).toHaveBeenCalledWith({
        where: {
          doctorId: 1,
          isActive: true,
        },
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

      expect(result).toEqual(templates);
    });

    it('can filter templates by clinic and include inactive templates', async () => {
      prisma.scheduleTemplate.findMany.mockResolvedValue([]);

      await availabilityService.listScheduleTemplates({
        doctorId: 1,
        clinicId: 10,
        includeInactive: true,
      });

      expect(prisma.scheduleTemplate.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            doctorId: 1,
            clinicId: 10,
          },
        }),
      );
    });

    it('rejects an invalid doctor ID', async () => {
      await expect(
        availabilityService.listScheduleTemplates({
          doctorId: 0,
        }),
      ).rejects.toMatchObject({
        status: 400,
      });

      expect(prisma.scheduleTemplate.findMany).not.toHaveBeenCalled();
    });
  });
});
