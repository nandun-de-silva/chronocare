
'use strict';

jest.mock('../src/lib/prisma', () => ({
  $transaction: jest.fn(),
  availabilityBlock: {
    findMany: jest.fn(),
  },
}));

const prisma = require('../src/lib/prisma');
const availabilityService = require('../src/services/availability.service');

describe('Availability blocks', () => {
  let tx;

  const validBlockInput = {
    doctorId: 1,
    clinicId: 10,
    date: '2026-11-11',
    startsAt: '09:00',
    endsAt: '10:00',
    reason: 'Doctor unavailable',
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
          id: 50,
        }),
      },
      availabilityBlock: {
        create: jest.fn().mockResolvedValue({
          id: 90,
          doctorId: 1,
          clinicId: 10,
          startsAt: new Date('2026-11-11T03:30:00.000Z'),
          endsAt: new Date('2026-11-11T04:30:00.000Z'),
          reason: 'Doctor unavailable',
        }),
      },
      timeSlot: {
        findMany: jest.fn().mockResolvedValue([
          {
            id: 101,
            startsAt: new Date('2026-11-11T03:30:00.000Z'),
            endsAt: new Date('2026-11-11T04:00:00.000Z'),
            activeAllocation: null,
          },
          {
            id: 102,
            startsAt: new Date('2026-11-11T04:00:00.000Z'),
            endsAt: new Date('2026-11-11T04:30:00.000Z'),
            activeAllocation: null,
          },
        ]),
        updateMany: jest.fn().mockResolvedValue({
          count: 2,
        }),
      },
    };

    prisma.$transaction.mockImplementation(async (callback) => callback(tx));
  });

  describe('createAvailabilityBlock', () => {
    it('creates a clinic-specific block and deactivates affected free slots', async () => {
      const result = await availabilityService.createAvailabilityBlock(
        validBlockInput
      );

      expect(tx.timeSlot.findMany).toHaveBeenCalledWith({
        where: {
          isActive: true,
          startsAt: {
            lt: new Date('2026-11-11T04:30:00.000Z'),
          },
          endsAt: {
            gt: new Date('2026-11-11T03:30:00.000Z'),
          },
          session: {
            doctorId: 1,
            isActive: true,
            clinicId: 10,
          },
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

      expect(tx.availabilityBlock.create).toHaveBeenCalledWith({
        data: {
          doctorId: 1,
          clinicId: 10,
          startsAt: new Date('2026-11-11T03:30:00.000Z'),
          endsAt: new Date('2026-11-11T04:30:00.000Z'),
          reason: 'Doctor unavailable',
        },
      });

      expect(tx.timeSlot.updateMany).toHaveBeenCalledWith({
        where: {
          id: {
            in: [101, 102],
          },
          isActive: true,
        },
        data: {
          isActive: false,
        },
      });

      expect(result.block.id).toBe(90);
      expect(result.deactivatedSlotCount).toBe(2);
    });

    it('rejects a block when an affected slot has an active appointment allocation', async () => {
      tx.timeSlot.findMany.mockResolvedValue([
        {
          id: 101,
          startsAt: new Date('2026-11-11T03:30:00.000Z'),
          endsAt: new Date('2026-11-11T04:00:00.000Z'),
          activeAllocation: {
            appointment: {
              id: 500,
              reference: 'CC-APT-500',
              status: 'Confirmed',
            },
          },
        },
      ]);

      await expect(
        availabilityService.createAvailabilityBlock(validBlockInput)
      ).rejects.toMatchObject({
        status: 409,
        code: 'BOOKED_SLOTS_AFFECTED',
        details: {
          affectedAppointmentCount: 1,
          affectedAppointments: [
            expect.objectContaining({
              timeSlotId: 101,
              appointment: {
                id: 500,
                reference: 'CC-APT-500',
                status: 'Confirmed',
              },
            }),
          ],
        },
      });

      expect(tx.availabilityBlock.create).not.toHaveBeenCalled();
      expect(tx.timeSlot.updateMany).not.toHaveBeenCalled();
    });

    it('rejects a block when any one of several affected slots is booked', async () => {
      tx.timeSlot.findMany.mockResolvedValue([
        {
          id: 101,
          startsAt: new Date('2026-11-11T03:30:00.000Z'),
          endsAt: new Date('2026-11-11T04:00:00.000Z'),
          activeAllocation: null,
        },
        {
          id: 102,
          startsAt: new Date('2026-11-11T04:00:00.000Z'),
          endsAt: new Date('2026-11-11T04:30:00.000Z'),
          activeAllocation: {
            appointment: {
              id: 501,
              reference: 'CC-APT-501',
              status: 'Pending',
            },
          },
        },
      ]);

      await expect(
        availabilityService.createAvailabilityBlock(validBlockInput)
      ).rejects.toMatchObject({
        status: 409,
        code: 'BOOKED_SLOTS_AFFECTED',
        details: {
          affectedAppointmentCount: 1,
        },
      });

      expect(tx.availabilityBlock.create).not.toHaveBeenCalled();
      expect(tx.timeSlot.updateMany).not.toHaveBeenCalled();
    });

    it('supports a doctor-wide block without a clinic ID', async () => {
      const input = {
        doctorId: 1,
        date: '2026-11-11',
        startsAt: '09:00',
        endsAt: '10:00',
      };

      await availabilityService.createAvailabilityBlock(input);

      expect(tx.availabilityBlock.create).toHaveBeenCalledWith({
        data: {
          doctorId: 1,
          clinicId: null,
          startsAt: new Date('2026-11-11T03:30:00.000Z'),
          endsAt: new Date('2026-11-11T04:30:00.000Z'),
          reason: null,
        },
      });

      expect(tx.timeSlot.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            session: {
              doctorId: 1,
              isActive: true,
            },
          }),
        })
      );

      expect(tx.clinic.findUnique).not.toHaveBeenCalled();
      expect(tx.doctorClinic.findUnique).not.toHaveBeenCalled();
    });

    it('rejects a block whose end time is not after its start time', async () => {
      await expect(
        availabilityService.createAvailabilityBlock({
          ...validBlockInput,
          startsAt: '10:00',
          endsAt: '09:00',
        })
      ).rejects.toMatchObject({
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
        availabilityService.createAvailabilityBlock(validBlockInput)
      ).rejects.toMatchObject({
        status: 404,
        code: 'DOCTOR_NOT_AVAILABLE',
      });

      expect(tx.timeSlot.findMany).not.toHaveBeenCalled();
      expect(tx.availabilityBlock.create).not.toHaveBeenCalled();
    });

    it('rejects a clinic-specific block when the doctor is not assigned to that clinic', async () => {
      tx.doctorClinic.findUnique.mockResolvedValue(null);

      await expect(
        availabilityService.createAvailabilityBlock(validBlockInput)
      ).rejects.toMatchObject({
        status: 403,
        code: 'DOCTOR_CLINIC_ASSIGNMENT_REQUIRED',
      });

      expect(tx.timeSlot.findMany).not.toHaveBeenCalled();
      expect(tx.availabilityBlock.create).not.toHaveBeenCalled();
    });

    it('rejects a reason longer than 255 characters', async () => {
      await expect(
        availabilityService.createAvailabilityBlock({
          ...validBlockInput,
          reason: 'x'.repeat(256),
        })
      ).rejects.toMatchObject({
        status: 400,
      });

      expect(prisma.$transaction).not.toHaveBeenCalled();
    });
  });

  describe('listAvailabilityBlocks', () => {
    it('lists blocks overlapping the requested date range', async () => {
      const blocks = [
        {
          id: 90,
          doctorId: 1,
          clinicId: 10,
          reason: 'Doctor unavailable',
        },
      ];

      prisma.availabilityBlock.findMany.mockResolvedValue(blocks);

      const result = await availabilityService.listAvailabilityBlocks({
        doctorId: 1,
        from: '2026-11-11',
        to: '2026-11-12',
      });

      expect(prisma.availabilityBlock.findMany).toHaveBeenCalledWith({
        where: {
          doctorId: 1,
          startsAt: {
            lt: new Date('2026-11-12T18:30:00.000Z'),
          },
          endsAt: {
            gt: new Date('2026-11-10T18:30:00.000Z'),
          },
        },
        orderBy: {
          startsAt: 'asc',
        },
      });

      expect(result).toEqual(blocks);
    });

    it('includes clinic-specific and doctor-wide blocks when filtering by clinic', async () => {
      prisma.availabilityBlock.findMany.mockResolvedValue([]);

      await availabilityService.listAvailabilityBlocks({
        doctorId: 1,
        clinicId: 10,
        from: '2026-11-11',
        to: '2026-11-12',
      });

      expect(prisma.availabilityBlock.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            doctorId: 1,
            OR: [
              { clinicId: 10 },
              { clinicId: null },
            ],
          }),
        })
      );
    });

    it('rejects an invalid date range', async () => {
      await expect(
        availabilityService.listAvailabilityBlocks({
          doctorId: 1,
          from: '2026-11-12',
          to: '2026-11-11',
        })
      ).rejects.toMatchObject({
        status: 400,
      });

      expect(prisma.availabilityBlock.findMany).not.toHaveBeenCalled();
    });
  });
});
