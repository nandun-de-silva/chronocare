'use strict';

const {
  DoctorDashboardService,
  DoctorDashboardError,
} = require('../src/services/doctor-dashboard.service');

const { parseColomboDateTime } = require('../src/utils/colombo-time');

function createDatabase() {
  return {
    doctor: {
      findFirst: jest.fn(),
    },
    doctorClinic: {
      findFirst: jest.fn(),
    },
    appointment: {
      findMany: jest.fn(),
      count: jest.fn(),
    },
  };
}

function createAppointment({
  id = 1,
  status = 'Confirmed',
  startsAt = '2026-11-25T03:30:00.000Z',
  endsAt = '2026-11-25T04:00:00.000Z',
  doctorId = 4,
  clinicId = 1,
} = {}) {
  return {
    id,
    reference: `APT-${id}`,
    status,
    reason: 'General consultation',
    serviceNameSnapshot: 'General Veterinary Consultation',
    consultationType: {
      id: 1,
      name: 'In-person',
    },
    patient: {
      id: 10,
      mobileNumber: '0771234567',
      user: {
        fullName: 'Amara Perera',
      },
    },
    lastTimeSlot: {
      startsAt: new Date(startsAt),
      endsAt: new Date(endsAt),
      session: {
        doctorId,
        clinic: {
          id: clinicId,
          name: 'Kandy Veterinary Clinic',
          address: '25 Sample Road',
          city: 'Kandy',
        },
      },
    },
  };
}

describe('DoctorDashboardService', () => {
  let database;
  let service;

  const doctorId = 4;
  const now = new Date('2026-11-25T03:30:00.000Z');

  beforeEach(() => {
    database = createDatabase();
    service = new DoctorDashboardService(database);

    database.doctor.findFirst.mockResolvedValue({
      id: doctorId,
    });

    database.doctorClinic.findFirst.mockResolvedValue({
      id: 1,
    });

    database.appointment.findMany.mockResolvedValue([]);
    database.appointment.count.mockResolvedValue(0);
  });

  describe('getDashboard', () => {
    it('returns the dashboard structure and counts', async () => {
      database.appointment.count.mockResolvedValueOnce(3).mockResolvedValueOnce(8);

      const result = await service.getDashboard({ doctorId }, now);

      expect(result).toEqual({
        date: '2026-11-25',
        counts: {
          today: 3,
          thisWeek: 8,
        },
        todayAppointments: [],
        upcomingAppointments: [],
        filters: {
          from: null,
          to: null,
          clinicId: null,
        },
      });
    });

    it('checks that the doctor and user account are active', async () => {
      await service.getDashboard({ doctorId }, now);

      expect(database.doctor.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            id: doctorId,
            isActive: true,
            user: {
              is: {
                isActive: true,
              },
            },
          },
        }),
      );
    });

    it('rejects a missing or invalid doctor ID', async () => {
      await expect(service.getDashboard({}, now)).rejects.toBeInstanceOf(DoctorDashboardError);

      await expect(service.getDashboard({ doctorId: 'invalid' }, now)).rejects.toMatchObject({
        status: 400,
        code: 'INVALID_ID',
      });

      expect(database.doctor.findFirst).not.toHaveBeenCalled();
    });

    it('returns 404 when the doctor is inactive or unavailable', async () => {
      database.doctor.findFirst.mockResolvedValue(null);

      await expect(service.getDashboard({ doctorId }, now)).rejects.toMatchObject({
        status: 404,
        code: 'DOCTOR_NOT_AVAILABLE',
      });

      expect(database.appointment.findMany).not.toHaveBeenCalled();
    });

    it('returns the permitted patient, clinic and consultation details', async () => {
      const appointment = createAppointment();

      database.appointment.findMany.mockResolvedValueOnce([appointment]).mockResolvedValueOnce([]);

      const result = await service.getDashboard({ doctorId }, now);

      expect(result.todayAppointments).toEqual([
        {
          id: 1,
          reference: 'APT-1',
          status: 'Confirmed',
          serviceName: 'General Veterinary Consultation',
          consultationType: {
            id: 1,
            name: 'In-person',
          },
          patient: {
            id: 10,
            name: 'Amara Perera',
          },
          timeSlot: {
            startsAt: new Date('2026-11-25T03:30:00.000Z'),
            endsAt: new Date('2026-11-25T04:00:00.000Z'),
          },
          clinic: {
            id: 1,
            name: 'Kandy Veterinary Clinic',
            address: '25 Sample Road',
            city: 'Kandy',
          },
        },
      ]);

      expect(result.todayAppointments[0].patient).not.toHaveProperty('mobileNumber');
      expect(result.todayAppointments[0]).not.toHaveProperty('reason');
    });

    it('orders appointments by their scheduled start time', async () => {
      await service.getDashboard({ doctorId }, now);

      expect(database.appointment.findMany).toHaveBeenCalledTimes(2);

      for (const [query] of database.appointment.findMany.mock.calls) {
        expect(query.orderBy).toEqual({
          lastTimeSlot: {
            startsAt: 'asc',
          },
        });
      }
    });

    it('filters today appointments using Colombo calendar-day boundaries', async () => {
      await service.getDashboard({ doctorId }, now);

      const todayQuery = database.appointment.findMany.mock.calls[0][0];

      expect(todayQuery.where.lastTimeSlot.is.startsAt).toEqual({
        gte: parseColomboDateTime('2026-11-25', '00:00'),
        lt: parseColomboDateTime('2026-11-26', '00:00'),
      });

      expect(todayQuery.where.lastTimeSlot.is.session.is.doctorId).toBe(doctorId);
    });

    it('includes all confirmed appointment statuses in the daily list', async () => {
      await service.getDashboard({ doctorId }, now);

      const todayQuery = database.appointment.findMany.mock.calls[0][0];

      expect(todayQuery.where.status).toBeUndefined();
      expect(todayQuery.where.confirmedAt).toEqual({
        not: null,
      });
    });

    it('filters upcoming appointments to confirmed active booking statuses', async () => {
      await service.getDashboard({ doctorId }, now);

      const upcomingQuery = database.appointment.findMany.mock.calls[1][0];

      expect(upcomingQuery.where.status).toEqual({
        in: ['Confirmed', 'Rescheduled'],
      });

      expect(upcomingQuery.where.confirmedAt).toEqual({
        not: null,
      });
    });

    it('requires confirmed bookings in all four appointment queries', async () => {
      await service.getDashboard({ doctorId }, now);

      expect(database.appointment.findMany).toHaveBeenCalledTimes(2);
      expect(database.appointment.count).toHaveBeenCalledTimes(2);

      for (const [query] of database.appointment.findMany.mock.calls) {
        expect(query.where.confirmedAt).toEqual({
          not: null,
        });
      }

      for (const [query] of database.appointment.count.mock.calls) {
        expect(query.where.confirmedAt).toEqual({
          not: null,
        });
      }
    });

    it.each([
      {
        description: 'a Pending booking hold',
        status: 'Pending',
      },
      {
        description: 'an expired hold stored as Cancelled',
        status: 'Cancelled',
      },
    ])('does not display or count $description', async ({ status }) => {
      const unconfirmedHold = {
        ...createAppointment({ status }),
        confirmedAt: null,
      };

      // The mocked database returns no matching records because the service
      // must filter for confirmedAt != null in every relevant query.
      database.appointment.findMany.mockResolvedValueOnce([]).mockResolvedValueOnce([]);

      database.appointment.count.mockResolvedValueOnce(0).mockResolvedValueOnce(0);

      const result = await service.getDashboard({ doctorId }, now);

      expect(result.todayAppointments).toEqual([]);
      expect(result.upcomingAppointments).toEqual([]);
      expect(result.counts).toEqual({
        today: 0,
        thisWeek: 0,
      });

      expect(unconfirmedHold.confirmedAt).toBeNull();

      for (const [query] of database.appointment.findMany.mock.calls) {
        expect(query.where.confirmedAt).toEqual({
          not: null,
        });
      }

      for (const [query] of database.appointment.count.mock.calls) {
        expect(query.where.confirmedAt).toEqual({
          not: null,
        });
      }

      if (status === 'Pending') {
        const upcomingQuery = database.appointment.findMany.mock.calls[1][0];

        expect(upcomingQuery.where.status.in).not.toContain('Pending');
      }
    });

    it('uses the default upcoming date range after today', async () => {
      await service.getDashboard({ doctorId }, now);

      const upcomingQuery = database.appointment.findMany.mock.calls[1][0];

      expect(upcomingQuery.where.lastTimeSlot.is.startsAt).toEqual({
        gte: parseColomboDateTime('2026-11-26', '00:00'),
        lt: parseColomboDateTime('2026-12-03', '00:00'),
      });
    });

    it('supports a selected date range', async () => {
      await service.getDashboard(
        {
          doctorId,
          from: '2026-11-27',
          to: '2026-11-29',
        },
        now,
      );

      const upcomingQuery = database.appointment.findMany.mock.calls[1][0];

      expect(upcomingQuery.where.lastTimeSlot.is.startsAt).toEqual({
        gte: parseColomboDateTime('2026-11-27', '00:00'),
        lt: parseColomboDateTime('2026-11-30', '00:00'),
      });
    });

    it('filters appointments and counts by the selected clinic', async () => {
      await service.getDashboard(
        {
          doctorId,
          clinicId: '2',
        },
        now,
      );

      expect(database.doctorClinic.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            doctorId,
            clinicId: 2,
            clinic: {
              is: {
                isActive: true,
              },
            },
          },
        }),
      );

      for (const [query] of database.appointment.findMany.mock.calls) {
        expect(query.where.lastTimeSlot.is.session.is).toMatchObject({
          doctorId,
          clinicId: 2,
        });
      }

      for (const [query] of database.appointment.count.mock.calls) {
        expect(query.where.lastTimeSlot.is.session.is).toMatchObject({
          doctorId,
          clinicId: 2,
        });
      }
    });

    it('rejects a clinic that is not assigned to the doctor', async () => {
      database.doctorClinic.findFirst.mockResolvedValue(null);

      await expect(
        service.getDashboard(
          {
            doctorId,
            clinicId: '99',
          },
          now,
        ),
      ).rejects.toMatchObject({
        status: 404,
        code: 'DOCTOR_CLINIC_NOT_AVAILABLE',
      });

      expect(database.appointment.findMany).not.toHaveBeenCalled();
    });

    it('rejects an invalid clinic ID', async () => {
      await expect(
        service.getDashboard(
          {
            doctorId,
            clinicId: 'invalid',
          },
          now,
        ),
      ).rejects.toMatchObject({
        status: 400,
        code: 'INVALID_ID',
      });

      expect(database.appointment.findMany).not.toHaveBeenCalled();
    });

    it('rejects an invalid calendar date', async () => {
      await expect(
        service.getDashboard(
          {
            doctorId,
            from: '2026-02-30',
            to: '2026-03-01',
          },
          now,
        ),
      ).rejects.toMatchObject({
        status: 400,
        code: 'INVALID_DATE_RANGE',
      });
    });

    it('rejects a date range where the end is before the start', async () => {
      await expect(
        service.getDashboard(
          {
            doctorId,
            from: '2026-11-29',
            to: '2026-11-27',
          },
          now,
        ),
      ).rejects.toMatchObject({
        status: 400,
        code: 'INVALID_DATE_RANGE',
      });
    });

    it('rejects a date range exceeding the maximum', async () => {
      await expect(
        service.getDashboard(
          {
            doctorId,
            from: '2026-11-01',
            to: '2026-12-02',
          },
          now,
        ),
      ).rejects.toMatchObject({
        status: 400,
        code: 'DATE_RANGE_TOO_LARGE',
      });
    });

    it('does not select mobile numbers, visit reasons or confidential clinical fields', async () => {
      const appointment = {
        ...createAppointment(),
        consultationNote: {
          notes: 'Confidential clinical notes',
          diagnosis: 'Confidential diagnosis',
          treatment: 'Confidential treatment',
        },
      };

      database.appointment.findMany.mockResolvedValueOnce([appointment]).mockResolvedValueOnce([]);

      const result = await service.getDashboard({ doctorId }, now);

      expect(result.todayAppointments[0]).not.toHaveProperty('consultationNote');
      expect(result.todayAppointments[0]).not.toHaveProperty('diagnosis');
      expect(result.todayAppointments[0]).not.toHaveProperty('treatment');
      expect(result.todayAppointments[0]).not.toHaveProperty('reason');
      expect(result.todayAppointments[0].patient).not.toHaveProperty('mobileNumber');

      const todayQuery = database.appointment.findMany.mock.calls[0][0];

      expect(todayQuery.select).toBeDefined();
      expect(todayQuery.select).not.toHaveProperty('reason');
      expect(todayQuery.select).not.toHaveProperty('consultationNote');
      expect(todayQuery.select.patient.select).not.toHaveProperty('mobileNumber');
    });

    it('does not query appointments belonging to another doctor', async () => {
      await service.getDashboard({ doctorId }, now);

      for (const [query] of database.appointment.findMany.mock.calls) {
        expect(query.where.lastTimeSlot.is.session.is.doctorId).toBe(doctorId);
      }

      for (const [query] of database.appointment.count.mock.calls) {
        expect(query.where.lastTimeSlot.is.session.is.doctorId).toBe(doctorId);
      }
    });

    it('returns the selected filters in the dashboard response', async () => {
      const result = await service.getDashboard(
        {
          doctorId,
          from: '2026-11-27',
          to: '2026-11-29',
          clinicId: '1',
        },
        now,
      );

      expect(result.filters).toEqual({
        from: '2026-11-27',
        to: '2026-11-29',
        clinicId: 1,
      });
    });
  });
});
