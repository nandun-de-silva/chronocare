'use strict';

const { DoctorDashboardService } = require('../src/services/doctor-dashboard.service');
function createTransaction() {
  return {
    $queryRaw: jest.fn().mockResolvedValue([]),
    appointment: {
      findFirst: jest.fn(),
      update: jest.fn().mockResolvedValue({}),
    },
    appointmentStatusHistory: {
      create: jest.fn().mockResolvedValue({}),
    },
    auditLog: {
      create: jest.fn().mockResolvedValue({}),
    },
  };
}

function createDatabase(tx) {
  return {
    $transaction: jest.fn(async (callback) => callback(tx)),
  };
}

function createAppointment({
  id = 25,
  status = 'Confirmed',
  startsAt = '2026-11-25T03:30:00.000Z',
  timeSlotId = 100,
} = {}) {
  return {
    id,
    status,
    timeSlotId,
    lastTimeSlot: {
      startsAt: new Date(startsAt),
    },
  };
}

describe('DoctorDashboardService.completeAppointment', () => {
  let tx;
  let database;
  let service;

  const doctorId = 4;
  const appointmentId = 25;
  const actor = {
    userId: 8,
  };
  const ip = '127.0.0.1';
  const now = new Date('2026-11-25T03:30:00.000Z');

  beforeEach(() => {
    tx = createTransaction();
    database = createDatabase(tx);
    service = new DoctorDashboardService(database);

    tx.appointment.findFirst.mockResolvedValue(
      createAppointment({
        id: appointmentId,
      }),
    );
  });

  describe('successful completion', () => {
    it('completes the doctors own started appointment', async () => {
      const result = await service.completeAppointment(
        {
          doctorId,
          appointmentId,
          actor,
          ip,
        },
        now,
      );

      expect(result).toEqual({
        id: appointmentId,
        status: 'Completed',
      });

      expect(database.$transaction).toHaveBeenCalledTimes(1);
      expect(tx.$queryRaw).toHaveBeenCalledTimes(1);

      expect(tx.appointment.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            id: appointmentId,
            lastTimeSlot: {
              is: {
                session: {
                  is: {
                    doctorId,
                  },
                },
              },
            },
          },
        }),
      );

      expect(tx.appointment.update).toHaveBeenCalledWith({
        where: {
          id: appointmentId,
        },
        data: {
          status: 'Completed',
        },
      });
    });

    it('creates appointment status history', async () => {
      await service.completeAppointment(
        {
          doctorId,
          appointmentId,
          actor,
          ip,
        },
        now,
      );

      expect(tx.appointmentStatusHistory.create).toHaveBeenCalledWith({
        data: {
          appointmentId,
          previousStatus: 'Confirmed',
          newStatus: 'Completed',
          previousTimeSlotId: 100,
          newTimeSlotId: 100,
          changedByUserId: actor.userId,
          reason: 'Marked Completed by doctor.',
        },
      });
    });

    it('creates the audit log for the completion', async () => {
      await service.completeAppointment(
        {
          doctorId,
          appointmentId,
          actor,
          ip,
        },
        now,
      );

      expect(tx.auditLog.create).toHaveBeenCalledWith({
        data: {
          userId: actor.userId,
          action: 'APPOINTMENT_COMPLETED_BY_DOCTOR',
          recordType: 'Appointment',
          recordId: String(appointmentId),
          ipAddress: ip,
        },
      });
    });

    it('completes a Rescheduled appointment', async () => {
      tx.appointment.findFirst.mockResolvedValue(
        createAppointment({
          status: 'Rescheduled',
        }),
      );

      const result = await service.completeAppointment(
        {
          doctorId,
          appointmentId,
          actor,
          ip,
        },
        now,
      );

      expect(result.status).toBe('Completed');

      expect(tx.appointmentStatusHistory.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            previousStatus: 'Rescheduled',
            newStatus: 'Completed',
          }),
        }),
      );
    });

    it('uses null for the audit IP address when no IP is provided', async () => {
      await service.completeAppointment(
        {
          doctorId,
          appointmentId,
          actor,
        },
        now,
      );

      expect(tx.auditLog.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            ipAddress: null,
          }),
        }),
      );
    });
  });

  describe('validation and ownership', () => {
    it('rejects a missing doctor ID', async () => {
      await expect(
        service.completeAppointment(
          {
            appointmentId,
            actor,
          },
          now,
        ),
      ).rejects.toMatchObject({
        status: 400,
        code: 'INVALID_ID',
      });

      expect(database.$transaction).not.toHaveBeenCalled();
    });

    it('rejects an invalid appointment ID', async () => {
      await expect(
        service.completeAppointment(
          {
            doctorId,
            appointmentId: 'invalid',
            actor,
          },
          now,
        ),
      ).rejects.toMatchObject({
        status: 400,
        code: 'INVALID_ID',
      });

      expect(database.$transaction).not.toHaveBeenCalled();
    });

    it('rejects an invalid authenticated user ID', async () => {
      await expect(
        service.completeAppointment(
          {
            doctorId,
            appointmentId,
            actor: {
              userId: 'invalid',
            },
          },
          now,
        ),
      ).rejects.toMatchObject({
        status: 400,
        code: 'INVALID_ID',
      });

      expect(database.$transaction).not.toHaveBeenCalled();
    });

    it('returns 404 when the appointment does not belong to the doctor', async () => {
      tx.appointment.findFirst.mockResolvedValue(null);

      await expect(
        service.completeAppointment(
          {
            doctorId,
            appointmentId,
            actor,
            ip,
          },
          now,
        ),
      ).rejects.toMatchObject({
        status: 404,
        code: 'APPOINTMENT_NOT_FOUND',
      });

      expect(tx.appointment.update).not.toHaveBeenCalled();
      expect(tx.appointmentStatusHistory.create).not.toHaveBeenCalled();
      expect(tx.auditLog.create).not.toHaveBeenCalled();
    });
  });

  describe('appointment status and timing', () => {
    it.each(['Pending', 'Cancelled', 'Completed'])(
      'rejects an appointment with status %s',
      async (status) => {
        tx.appointment.findFirst.mockResolvedValue(
          createAppointment({
            status,
          }),
        );

        await expect(
          service.completeAppointment(
            {
              doctorId,
              appointmentId,
              actor,
              ip,
            },
            now,
          ),
        ).rejects.toMatchObject({
          status: 409,
          code: 'APPOINTMENT_NOT_COMPLETABLE',
        });

        expect(tx.appointment.update).not.toHaveBeenCalled();
        expect(tx.appointmentStatusHistory.create).not.toHaveBeenCalled();
        expect(tx.auditLog.create).not.toHaveBeenCalled();
      },
    );

    it('rejects an appointment before its scheduled start time', async () => {
      tx.appointment.findFirst.mockResolvedValue(
        createAppointment({
          startsAt: '2026-11-25T04:00:00.000Z',
        }),
      );

      await expect(
        service.completeAppointment(
          {
            doctorId,
            appointmentId,
            actor,
            ip,
          },
          now,
        ),
      ).rejects.toMatchObject({
        status: 409,
        code: 'APPOINTMENT_NOT_STARTED',
      });

      expect(tx.appointment.update).not.toHaveBeenCalled();
      expect(tx.appointmentStatusHistory.create).not.toHaveBeenCalled();
      expect(tx.auditLog.create).not.toHaveBeenCalled();
    });

    it('allows completion exactly at the scheduled start time', async () => {
      tx.appointment.findFirst.mockResolvedValue(
        createAppointment({
          startsAt: now.toISOString(),
        }),
      );

      const result = await service.completeAppointment(
        {
          doctorId,
          appointmentId,
          actor,
          ip,
        },
        now,
      );

      expect(result).toEqual({
        id: appointmentId,
        status: 'Completed',
      });

      expect(tx.appointment.update).toHaveBeenCalled();
    });
  });
});
