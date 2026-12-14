'use strict';

jest.mock('../src/lib/prisma', () => ({
  $transaction: jest.fn(),
}));

const prisma = require('../src/lib/prisma');
const bookingService = require('../src/services/booking.service');
const notifications = require('../src/services/notification.service');

describe('Booking service', () => {
  let tx;

  const fixedNow = new Date('2026-11-16T03:00:00.000Z');

  const patient = {
    id: 3,
    userId: 7,
    user: {
      id: 7,
      isActive: true,
      emailVerifiedAt: new Date('2026-11-01T00:00:00.000Z'),
    },
  };

  const slot = {
    id: 20,
    isActive: true,
    startsAt: new Date('2026-11-16T04:00:00.000Z'),
    endsAt: new Date('2026-11-16T04:30:00.000Z'),
    activeAllocation: null,
    session: {
      id: 10,
      isActive: true,
      startsAt: new Date('2026-11-16T04:00:00.000Z'),
      endsAt: new Date('2026-11-16T05:00:00.000Z'),
      doctor: {
        id: 5,
        isActive: true,
        specialisationId: 2,
        consultationFee: 2500,
        user: {
          id: 8,
          isActive: true,
        },
      },
      clinic: {
        id: 10,
        isActive: true,
      },
    },
  };

  const service = {
    id: 30,
    name: 'General Consultation',
    isActive: true,
    specialisationId: 2,
  };

  const consultationType = {
    id: 40,
    name: 'In-person',
    isActive: true,
  };

  const bookingResult = {
    id: 100,
    reference: 'CC-APT-TEST123456',
    patientId: 3,
    timeSlotId: 20,
    status: 'Pending',
  };

  const validBookingInput = {
    patientId: 3,
    userId: 7,
    timeSlotId: 20,
    serviceId: 30,
    consultationTypeId: 40,
    reason: 'General check-up',
  };

  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(fixedNow);
    jest.clearAllMocks();

    tx = {
      // CC-92: return active records for the doctor, clinic and service locks.
      // The patient lock does not need a returned record for these unit tests.
      $queryRaw: jest.fn().mockImplementation((query) => {
        const sql = query.join(' ');

        if (sql.includes('FROM Doctor')) {
          return Promise.resolve([{ isActive: 1 }]);
        }

        if (sql.includes('FROM Clinic')) {
          return Promise.resolve([{ isActive: 1 }]);
        }

        if (sql.includes('FROM Service')) {
          return Promise.resolve([{ isActive: 1 }]);
        }

        if (sql.includes('FROM TimeSlot')) {
          return Promise.resolve([{ isActive: 1 }]);
        }

        return Promise.resolve([]);
      }),

      patient: {
        findUnique: jest.fn().mockResolvedValue(patient),
      },

      timeSlot: {
        findUnique: jest.fn().mockResolvedValue(slot),
      },

      doctorService: {
        findUnique: jest.fn().mockResolvedValue({ id: 1 }),
      },

      doctorConsultationType: {
        findUnique: jest.fn().mockResolvedValue({ id: 2 }),
      },

      service: {
        findUnique: jest.fn().mockResolvedValue(service),
      },

      consultationType: {
        findUnique: jest.fn().mockResolvedValue(consultationType),
      },

      availabilityBlock: {
        findFirst: jest.fn().mockResolvedValue(null),
      },

      appointment: {
        findMany: jest.fn().mockResolvedValue([]),
        findFirst: jest.fn().mockResolvedValue(null),
        create: jest.fn().mockResolvedValue({ id: 100 }),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
        findUnique: jest.fn().mockResolvedValue(bookingResult),
      },

      slotAllocation: {
        findUnique: jest.fn().mockResolvedValue(null),
        create: jest.fn().mockResolvedValue({ id: 1 }),
        deleteMany: jest.fn().mockResolvedValue({ count: 1 }),
      },

      appointmentStatusHistory: {
        create: jest.fn().mockResolvedValue({ id: 1 }),
      },

      notification: {
        create: jest.fn().mockResolvedValue({ id: 1 }),
      },
    };

    prisma.$transaction.mockImplementation(async (callback) => callback(tx));
    // CC-53: the email sender is tested in notification.service.test.js.
    jest.spyOn(notifications, 'deliverSoon').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe('createPendingBooking', () => {
    it('creates a Pending appointment and allocates its time slot', async () => {
      const result = await bookingService.createPendingBooking(validBookingInput);

      expect(tx.$queryRaw).toHaveBeenCalled();

      expect(tx.patient.findUnique).toHaveBeenCalledWith({
        where: { id: 3 },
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

      expect(tx.appointment.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          patientId: 3,
          timeSlotId: 20,
          serviceId: 30,
          consultationTypeId: 40,
          status: 'Pending',
          serviceNameSnapshot: 'General Consultation',
          feeSnapshot: 2500,
          reason: 'General check-up',
        }),
      });

      expect(tx.slotAllocation.create).toHaveBeenCalledWith({
        data: {
          appointmentId: 100,
          timeSlotId: 20,
        },
      });

      expect(tx.appointmentStatusHistory.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          appointmentId: 100,
          previousStatus: null,
          newStatus: 'Pending',
          newTimeSlotId: 20,
          changedByUserId: 7,
        }),
      });

      expect(result).toEqual(bookingResult);
    });

    it('rejects an invalid patient ID before accessing the database', async () => {
      await expect(
        bookingService.createPendingBooking({
          ...validBookingInput,
          patientId: 0,
        }),
      ).rejects.toMatchObject({
        status: 400,
      });

      expect(prisma.$transaction).not.toHaveBeenCalled();
    });

    it('rejects a patient whose account has not verified their email', async () => {
      tx.patient.findUnique.mockResolvedValue({
        ...patient,
        user: {
          ...patient.user,
          emailVerifiedAt: null,
        },
      });

      await expect(bookingService.createPendingBooking(validBookingInput)).rejects.toMatchObject({
        status: 403,
        code: 'EMAIL_NOT_VERIFIED',
      });

      expect(tx.appointment.create).not.toHaveBeenCalled();
    });

    it('rejects a patient ID that does not belong to the authenticated user', async () => {
      tx.patient.findUnique.mockResolvedValue({
        ...patient,
        userId: 99,
      });

      await expect(bookingService.createPendingBooking(validBookingInput)).rejects.toMatchObject({
        status: 403,
        code: 'PATIENT_PROFILE_REQUIRED',
      });

      expect(tx.appointment.create).not.toHaveBeenCalled();
    });

    it('rejects a past time slot', async () => {
      tx.timeSlot.findUnique.mockResolvedValue({
        ...slot,
        startsAt: new Date('2026-11-16T02:00:00.000Z'),
      });

      await expect(bookingService.createPendingBooking(validBookingInput)).rejects.toMatchObject({
        status: 400,
        code: 'PAST_SLOT',
      });

      expect(tx.appointment.create).not.toHaveBeenCalled();
    });

    it('rejects a time slot outside the session boundary', async () => {
      tx.timeSlot.findUnique.mockResolvedValue({
        ...slot,
        startsAt: new Date('2026-11-16T03:30:00.000Z'),
        session: {
          ...slot.session,
          startsAt: new Date('2026-11-16T04:00:00.000Z'),
        },
      });

      await expect(bookingService.createPendingBooking(validBookingInput)).rejects.toMatchObject({
        status: 409,
        code: 'SLOT_OUTSIDE_SESSION',
      });

      expect(tx.appointment.create).not.toHaveBeenCalled();
    });

    it('rejects a time slot that overlaps a blocked period', async () => {
      tx.availabilityBlock.findFirst.mockResolvedValue({ id: 50 });

      await expect(bookingService.createPendingBooking(validBookingInput)).rejects.toMatchObject({
        status: 409,
        code: 'SLOT_BLOCKED',
      });

      expect(tx.appointment.create).not.toHaveBeenCalled();
    });

    it('rejects an inactive doctor', async () => {
      tx.timeSlot.findUnique.mockResolvedValue({
        ...slot,
        session: {
          ...slot.session,
          doctor: {
            ...slot.session.doctor,
            isActive: false,
          },
        },
      });

      await expect(bookingService.createPendingBooking(validBookingInput)).rejects.toMatchObject({
        status: 409,
        code: 'DOCTOR_NOT_AVAILABLE',
      });

      expect(tx.appointment.create).not.toHaveBeenCalled();
    });

    it('rejects an inactive clinic', async () => {
      tx.timeSlot.findUnique.mockResolvedValue({
        ...slot,
        session: {
          ...slot.session,
          clinic: {
            ...slot.session.clinic,
            isActive: false,
          },
        },
      });

      await expect(bookingService.createPendingBooking(validBookingInput)).rejects.toMatchObject({
        status: 409,
        code: 'CLINIC_NOT_AVAILABLE',
      });

      expect(tx.appointment.create).not.toHaveBeenCalled();
    });

    // CC-92: the slot read can show an old "active" value; the locked row decides.
    it.each([
      ['doctor', 2, 'DOCTOR_NOT_AVAILABLE'],
      ['clinic', 3, 'CLINIC_NOT_AVAILABLE'],
      ['service', 4, 'SERVICE_NOT_AVAILABLE'],
    ])(
      'refuses when the locked %s row is inactive although the first read said active',
      async (_name, call, code) => {
        tx.$queryRaw.mockImplementation(async () => {
          const n = tx.$queryRaw.mock.calls.length;
          return [{ id: 1, isActive: n === call ? 0 : 1 }];
        });

        await expect(bookingService.createPendingBooking(validBookingInput)).rejects.toMatchObject({
          status: 409,
          code,
        });

        expect(tx.appointment.create).not.toHaveBeenCalled();
      },
    );

    it('rejects an unavailable service', async () => {
      tx.service.findUnique.mockResolvedValue({
        ...service,
        isActive: false,
      });

      await expect(bookingService.createPendingBooking(validBookingInput)).rejects.toMatchObject({
        status: 409,
        code: 'SERVICE_NOT_AVAILABLE',
      });

      expect(tx.appointment.create).not.toHaveBeenCalled();
    });

    it('rejects an unavailable consultation type', async () => {
      tx.consultationType.findUnique.mockResolvedValue({
        ...consultationType,
        isActive: false,
      });

      await expect(bookingService.createPendingBooking(validBookingInput)).rejects.toMatchObject({
        status: 409,
        code: 'CONSULTATION_TYPE_NOT_AVAILABLE',
      });

      expect(tx.appointment.create).not.toHaveBeenCalled();
    });

    it('rejects a slot that already has an active allocation', async () => {
      tx.slotAllocation.findUnique.mockResolvedValueOnce(null).mockResolvedValueOnce({
        id: 9,
      });

      await expect(bookingService.createPendingBooking(validBookingInput)).rejects.toMatchObject({
        status: 409,
        code: 'SLOT_TAKEN',
      });

      expect(tx.appointment.create).not.toHaveBeenCalled();
    });

    it('rejects an overlapping active appointment belonging to the patient', async () => {
      tx.appointment.findFirst.mockResolvedValue({
        id: 200,
        reference: 'CC-APT-EXISTING',
      });

      await expect(bookingService.createPendingBooking(validBookingInput)).rejects.toMatchObject({
        status: 409,
        code: 'PATIENT_APPOINTMENT_OVERLAP',
      });

      expect(tx.appointment.create).not.toHaveBeenCalled();
    });

    it('releases an expired hold occupying the requested slot before booking', async () => {
      tx.slotAllocation.findUnique
        .mockResolvedValueOnce({
          id: 9,
          appointmentId: 90,
          timeSlotId: 20,
          appointment: {
            id: 90,
            timeSlotId: 20,
            status: 'Pending',
            createdAt: new Date('2026-11-16T02:40:00.000Z'),
          },
        })
        .mockResolvedValueOnce(null);

      const result = await bookingService.createPendingBooking(validBookingInput);

      expect(tx.appointment.updateMany).toHaveBeenCalledWith({
        where: {
          id: 90,
          status: 'Pending',
          createdAt: {
            lte: new Date('2026-11-16T02:50:00.000Z'),
          },
        },
        data: {
          status: 'Cancelled',
          cancelledAt: fixedNow,
          cancellationSource: 'SYSTEM',
          cancellationReason: 'The ten-minute booking hold expired.',
        },
      });

      expect(tx.slotAllocation.deleteMany).toHaveBeenCalledWith({
        where: {
          appointmentId: 90,
        },
      });

      expect(tx.appointmentStatusHistory.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          appointmentId: 90,
          previousStatus: 'Pending',
          newStatus: 'Cancelled',
        }),
      });

      expect(tx.appointment.create).toHaveBeenCalled();
      expect(result).toEqual(bookingResult);
    });

    it('converts a unique time-slot allocation conflict into SLOT_TAKEN', async () => {
      tx.slotAllocation.create.mockRejectedValue({
        code: 'P2002',
        meta: {
          target: ['timeSlotId'],
        },
      });

      await expect(bookingService.createPendingBooking(validBookingInput)).rejects.toMatchObject({
        status: 409,
        code: 'SLOT_TAKEN',
      });
    });

    it('rejects a reason longer than 500 characters', async () => {
      await expect(
        bookingService.createPendingBooking({
          ...validBookingInput,
          reason: 'x'.repeat(501),
        }),
      ).rejects.toMatchObject({
        status: 400,
      });

      expect(prisma.$transaction).not.toHaveBeenCalled();
    });
  });

  describe('confirmBooking', () => {
    const existingAppointment = {
      id: 100,
      reference: 'CC-APT-TEST123456',
      patientId: 3,
      timeSlotId: 20,
      serviceId: 30,
      status: 'Pending',
      patient: {
        user: {
          id: 7,
          emailCopyEnabled: true,
        },
      },
      lastTimeSlot: {
        session: {
          doctorId: 5,
          clinicId: 10,
          doctor: {
            user: {
              id: 8,
              emailCopyEnabled: true,
            },
          },
        },
      },
    };

    // CC-53: the extra fields the confirmation message needs (FR-NOT-01). Built on top of
    // existingAppointment so other changes to that fixture still apply here.
    const withNoticeFields = () => ({
      ...existingAppointment,
      consultationType: { name: 'In-person' },
      patient: {
        ...existingAppointment.patient,
        user: { ...existingAppointment.patient.user, fullName: 'Kamala Silva', isActive: true },
      },
      lastTimeSlot: {
        ...existingAppointment.lastTimeSlot,
        startsAt: new Date('2026-11-17T04:00:00.000Z'),
        session: {
          ...existingAppointment.lastTimeSlot.session,
          clinic: { name: 'ChronoCare Colombo' },
          doctor: {
            ...existingAppointment.lastTimeSlot.session.doctor,
            user: {
              ...existingAppointment.lastTimeSlot.session.doctor.user,
              fullName: 'Nimal Perera',
              isActive: true,
              emailCopyEnabled: false,
            },
          },
        },
      },
    });

    it('confirms a Pending appointment and queues notifications', async () => {
      tx.appointment.findFirst.mockResolvedValue(withNoticeFields());

      const result = await bookingService.confirmBooking({
        appointmentId: 100,
        patientId: 3,
        userId: 7,
      });

      expect(tx.appointment.updateMany).toHaveBeenCalledWith({
        where: {
          id: 100,
          patientId: 3,
          status: 'Pending',
          createdAt: {
            gt: new Date('2026-11-16T02:50:00.000Z'),
          },
        },
        data: {
          status: 'Confirmed',
          confirmedAt: fixedNow,
        },
      });

      expect(tx.appointmentStatusHistory.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          appointmentId: 100,
          previousStatus: 'Pending',
          newStatus: 'Confirmed',
          changedByUserId: 7,
        }),
      });

      // CC-53: in-app for both; an email copy only for the patient (the doctor turned
      // email copies off).
      const rows = tx.notification.create.mock.calls.map(([{ data }]) => data);
      expect(rows.map((r) => `${r.userId} ${r.channel} ${r.type}`)).toEqual([
        '7 IN_APP BOOKING_CONFIRMED',
        '7 EMAIL BOOKING_CONFIRMED',
        '8 IN_APP BOOKING_CONFIRMED',
      ]);
      // FR-NOT-01: reference, doctor, clinic, date, time and consultation type.
      expect(rows[0].message).toBe(
        'Your appointment CC-APT-TEST123456 with Dr Nimal Perera at ChronoCare Colombo on ' +
          'Tue, 17 Nov 2026 at 09:30 is confirmed. Consultation type: In-person.',
      );
      expect(notifications.deliverSoon).toHaveBeenCalledTimes(1);

      expect(result).toEqual(bookingResult);
    });

    it('does not confirm an appointment belonging to another user', async () => {
      tx.appointment.findFirst.mockResolvedValue({
        ...existingAppointment,
        patient: {
          user: {
            id: 99,
            emailCopyEnabled: true,
          },
        },
      });

      await expect(
        bookingService.confirmBooking({
          appointmentId: 100,
          patientId: 3,
          userId: 7,
        }),
      ).rejects.toMatchObject({
        status: 404,
        code: 'APPOINTMENT_NOT_FOUND',
      });

      expect(tx.appointment.updateMany).not.toHaveBeenCalled();
    });

    it('rejects confirmation when the hold has expired', async () => {
      tx.appointment.findFirst.mockResolvedValue(existingAppointment);
      tx.appointment.updateMany.mockResolvedValue({ count: 0 });

      await expect(
        bookingService.confirmBooking({
          appointmentId: 100,
          patientId: 3,
          userId: 7,
        }),
      ).rejects.toMatchObject({
        status: 409,
        code: 'HOLD_EXPIRED',
      });

      expect(tx.notification.create).not.toHaveBeenCalled();
    });

    it('does not confirm an appointment that cannot be conditionally updated', async () => {
      tx.appointment.findFirst.mockResolvedValue(existingAppointment);
      tx.appointment.updateMany.mockResolvedValue({ count: 0 });

      await expect(
        bookingService.confirmBooking({
          appointmentId: 100,
          patientId: 3,
          userId: 7,
        }),
      ).rejects.toMatchObject({
        status: 409,
        code: 'HOLD_EXPIRED',
      });

      expect(tx.appointmentStatusHistory.create).not.toHaveBeenCalled();
    });

    // CC-92: a hold made just before a deactivation must not become Confirmed.
    it.each([
      ['doctor', 2],
      ['clinic', 3],
      ['service', 4],
    ])('refuses to confirm when the %s was deactivated during the hold', async (_name, call) => {
      tx.appointment.findFirst.mockResolvedValue(existingAppointment);
      tx.$queryRaw.mockImplementation(async () => {
        const n = tx.$queryRaw.mock.calls.length;
        return [{ id: 1, isActive: n === call - 1 ? 0 : 1 }];
      });

      await expect(
        bookingService.confirmBooking({ appointmentId: 100, patientId: 3, userId: 7 }),
      ).rejects.toMatchObject({ status: 409, code: 'BOOKING_NO_LONGER_AVAILABLE' });

      expect(tx.appointment.updateMany).not.toHaveBeenCalled();
      expect(tx.appointmentStatusHistory.create).not.toHaveBeenCalled();
    });

    it('locks the doctor, clinic and service rows in that order before confirming', async () => {
      tx.appointment.findFirst.mockResolvedValue(existingAppointment);
      // Stop at the conditional update: only the locks taken before it matter here.
      tx.appointment.updateMany.mockResolvedValue({ count: 0 });

      await expect(
        bookingService.confirmBooking({ appointmentId: 100, patientId: 3, userId: 7 }),
      ).rejects.toMatchObject({ code: 'HOLD_EXPIRED' });

      const sql = tx.$queryRaw.mock.calls.map(([parts]) => parts.join('?'));
      expect(sql[0]).toMatch(/FROM Doctor WHERE id = \? FOR SHARE/);
      expect(sql[1]).toMatch(/FROM Clinic WHERE id = \? FOR SHARE/);
      expect(sql[2]).toMatch(/FROM Service WHERE id = \? FOR SHARE/);
      expect(tx.$queryRaw.mock.calls.map((c) => c[1])).toEqual([5, 10, 30]);
    });
  });

  describe('expireHolds', () => {
    it('cancels expired Pending appointments and releases their allocations', async () => {
      tx.appointment.findMany.mockResolvedValue([
        {
          id: 90,
          timeSlotId: 20,
          createdAt: new Date('2026-11-16T02:40:00.000Z'),
        },
        {
          id: 91,
          timeSlotId: 21,
          createdAt: new Date('2026-11-16T02:45:00.000Z'),
        },
      ]);

      const result = await bookingService.expireHolds();

      expect(tx.appointment.findMany).toHaveBeenCalledWith({
        where: {
          status: 'Pending',
          createdAt: {
            lte: new Date('2026-11-16T02:50:00.000Z'),
          },
        },
        select: {
          id: true,
          timeSlotId: true,
          createdAt: true,
        },
      });

      expect(tx.appointment.updateMany).toHaveBeenCalledTimes(2);
      expect(tx.slotAllocation.deleteMany).toHaveBeenCalledTimes(2);
      expect(tx.appointmentStatusHistory.create).toHaveBeenCalledTimes(2);

      expect(result).toBe(2);
    });

    it('does not release an allocation when the appointment was confirmed concurrently', async () => {
      tx.appointment.findMany.mockResolvedValue([
        {
          id: 90,
          timeSlotId: 20,
          createdAt: new Date('2026-11-16T02:40:00.000Z'),
        },
      ]);

      tx.appointment.updateMany.mockResolvedValue({ count: 0 });

      const result = await bookingService.expireHolds();

      expect(result).toBe(0);
      expect(tx.slotAllocation.deleteMany).not.toHaveBeenCalled();
      expect(tx.appointmentStatusHistory.create).not.toHaveBeenCalled();
    });

    it('returns zero when there are no expired holds', async () => {
      tx.appointment.findMany.mockResolvedValue([]);

      const result = await bookingService.expireHolds();

      expect(result).toBe(0);
      expect(tx.appointment.updateMany).not.toHaveBeenCalled();
    });
  });
});
