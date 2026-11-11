
'use strict';

jest.mock('../src/lib/prisma', () => ({
  $transaction: jest.fn(),
  session: {
    findMany: jest.fn(),
  },
}));

const prisma = require('../src/lib/prisma');
const availabilityService = require('../src/services/availability.service');

describe('Availability service', () => {
  let tx;

  const validSessionInput = {
    doctorId: 1,
    clinicId: 10,
    date: '2026-11-11',
    startsAt: '09:00',
    endsAt: '11:00',
    slotLength: 30,
  };

  const openingHour = {
    weekday: 3,
    opensAt: '08:00',
    closesAt: '17:00',
    isClosed: false,
  };

  beforeEach(() => {
    jest.clearAllMocks();

    tx = {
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
          id: 100,
        }),
      },
      clinicOpeningHour: {
        findUnique: jest.fn().mockResolvedValue(openingHour),
      },
      session: {
        findFirst: jest.fn().mockResolvedValue(null),
        create: jest.fn().mockResolvedValue({
          id: 50,
        }),
        findUnique: jest.fn().mockResolvedValue({
          id: 50,
          doctorId: 1,
          clinicId: 10,
          timeSlots: [],
        }),
      },
      timeSlot: {
        createMany: jest.fn().mockResolvedValue({
          count: 4,
        }),
      },
    };

    prisma.$transaction.mockImplementation(async (callback) => callback(tx));
  });

  describe('createSession', () => {
    it('creates a session and generates its time slots', async () => {
      const result = await availabilityService.createSession(
        validSessionInput
      );

      expect(tx.doctor.findUnique).toHaveBeenCalledWith({
        where: { id: 1 },
        select: {
          id: true,
          isActive: true,
        },
      });

      expect(tx.clinic.findUnique).toHaveBeenCalledWith({
        where: { id: 10 },
        select: {
          id: true,
          isActive: true,
        },
      });

      expect(tx.doctorClinic.findUnique).toHaveBeenCalled();

      expect(tx.clinicOpeningHour.findUnique).toHaveBeenCalledWith({
        where: {
          clinicId_weekday: {
            clinicId: 10,
            weekday: 3,
          },
        },
      });

      expect(tx.session.create).toHaveBeenCalledWith({
        data: {
          doctorId: 1,
          clinicId: 10,
          startsAt: new Date('2026-11-11T03:30:00.000Z'),
          endsAt: new Date('2026-11-11T05:30:00.000Z'),
          slotLength: 30,
          isActive: true,
        },
      });

      expect(tx.timeSlot.createMany).toHaveBeenCalledWith({
        data: expect.arrayContaining([
          {
            sessionId: 50,
            startsAt: new Date('2026-11-11T03:30:00.000Z'),
            endsAt: new Date('2026-11-11T04:00:00.000Z'),
            isActive: true,
          },
          {
            sessionId: 50,
            startsAt: new Date('2026-11-11T04:00:00.000Z'),
            endsAt: new Date('2026-11-11T04:30:00.000Z'),
            isActive: true,
          },
        ]),
      });

      expect(tx.timeSlot.createMany.mock.calls[0][0].data).toHaveLength(4);

      expect(tx.session.findUnique).toHaveBeenCalledWith({
        where: { id: 50 },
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

      expect(result.id).toBe(50);
    });

    it('rejects an invalid doctor ID before accessing the database', async () => {
      await expect(
        availabilityService.createSession({
          ...validSessionInput,
          doctorId: 0,
        })
      ).rejects.toMatchObject({
        name: 'AvailabilityServiceError',
        status: 400,
      });

      expect(prisma.$transaction).not.toHaveBeenCalled();
    });

    it('rejects an inactive doctor', async () => {
      tx.doctor.findUnique.mockResolvedValue({
        id: 1,
        isActive: false,
      });

      await expect(
        availabilityService.createSession(validSessionInput)
      ).rejects.toMatchObject({
        status: 404,
        code: 'DOCTOR_NOT_AVAILABLE',
      });

      expect(tx.session.create).not.toHaveBeenCalled();
      expect(tx.timeSlot.createMany).not.toHaveBeenCalled();
    });

    it('rejects a doctor who is not assigned to the clinic', async () => {
      tx.doctorClinic.findUnique.mockResolvedValue(null);

      await expect(
        availabilityService.createSession(validSessionInput)
      ).rejects.toMatchObject({
        status: 403,
        code: 'DOCTOR_CLINIC_ASSIGNMENT_REQUIRED',
      });

      expect(tx.session.create).not.toHaveBeenCalled();
    });

    it('rejects a session outside clinic opening hours', async () => {
      await expect(
        availabilityService.createSession({
          ...validSessionInput,
          startsAt: '07:00',
          endsAt: '09:00',
        })
      ).rejects.toMatchObject({
        status: 400,
        code: 'INVALID_SESSION',
      });

      expect(tx.session.create).not.toHaveBeenCalled();
    });

    it('rejects overlapping sessions for the same doctor', async () => {
      tx.session.findFirst.mockResolvedValue({
        id: 99,
        clinicId: 20,
        startsAt: new Date('2026-11-11T04:00:00.000Z'),
        endsAt: new Date('2026-11-11T06:00:00.000Z'),
      });

      await expect(
        availabilityService.createSession(validSessionInput)
      ).rejects.toMatchObject({
        status: 409,
        code: 'SESSION_OVERLAP',
        details: {
          conflictingSessionId: 99,
          conflictingClinicId: 20,
        },
      });

      expect(tx.session.create).not.toHaveBeenCalled();
      expect(tx.timeSlot.createMany).not.toHaveBeenCalled();
    });

    it('rejects a clinic that is inactive', async () => {
      tx.clinic.findUnique.mockResolvedValue({
        id: 10,
        isActive: false,
      });

      await expect(
        availabilityService.createSession(validSessionInput)
      ).rejects.toMatchObject({
        status: 404,
        code: 'CLINIC_NOT_AVAILABLE',
      });

      expect(tx.session.create).not.toHaveBeenCalled();
    });

    it('rejects a session when the clinic opening hours are missing', async () => {
      tx.clinicOpeningHour.findUnique.mockResolvedValue(null);

      await expect(
        availabilityService.createSession(validSessionInput)
      ).rejects.toMatchObject({
        status: 400,
        code: 'INVALID_SESSION',
      });

      expect(tx.session.create).not.toHaveBeenCalled();
    });
  });

  describe('listDoctorSessions', () => {
    it('lists sessions within the requested Colombo date range', async () => {
      const sessions = [
        {
          id: 50,
          doctorId: 1,
          clinicId: 10,
          timeSlots: [],
        },
      ];

      prisma.session.findMany.mockResolvedValue(sessions);

      const result = await availabilityService.listDoctorSessions({
        doctorId: 1,
        from: '2026-11-11',
        to: '2026-11-15',
      });

      expect(prisma.session.findMany).toHaveBeenCalledWith({
        where: {
          doctorId: 1,
          startsAt: {
            gte: new Date('2026-11-10T18:30:00.000Z'),
            lt: new Date('2026-11-15T18:30:00.000Z'),
          },
        },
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

      expect(result).toEqual(sessions);
    });

    it('can filter sessions by clinic', async () => {
      prisma.session.findMany.mockResolvedValue([]);

      await availabilityService.listDoctorSessions({
        doctorId: 1,
        clinicId: 10,
        from: '2026-11-11',
        to: '2026-11-15',
      });

      expect(prisma.session.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            doctorId: 1,
            clinicId: 10,
          }),
        })
      );
    });

    it('rejects an invalid date range', async () => {
      await expect(
        availabilityService.listDoctorSessions({
          doctorId: 1,
          from: '2026-11-20',
          to: '2026-11-10',
        })
      ).rejects.toMatchObject({
        status: 400,
      });

      expect(prisma.session.findMany).not.toHaveBeenCalled();
    });

    it('rejects an invalid doctor ID', async () => {
      await expect(
        availabilityService.listDoctorSessions({
          doctorId: -1,
          from: '2026-11-11',
          to: '2026-11-15',
        })
      ).rejects.toMatchObject({
        status: 400,
      });

      expect(prisma.session.findMany).not.toHaveBeenCalled();
    });
  });
});
