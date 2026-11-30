'use strict';

// The authenticated doctor's dashboard (CC-49).
// The database is mocked so these tests verify authentication, role restrictions,
// doctor ownership, filters, response structure, privacy and appointment completion.

const request = require('supertest');
const jwt = require('jsonwebtoken');

jest.mock('../src/lib/prisma', () => ({
  userSession: { findUnique: jest.fn(), update: jest.fn() },
  auditLog: { create: jest.fn() },
  doctor: { findFirst: jest.fn() },
  doctorClinic: { findFirst: jest.fn() },
  appointment: {
    findMany: jest.fn(),
    count: jest.fn(),
    findFirst: jest.fn(),
    update: jest.fn(),
  },
  appointmentStatusHistory: { create: jest.fn() },
  $queryRaw: jest.fn(),
  $transaction: jest.fn(),
}));

const app = require('../src/app');
const prisma = require('../src/lib/prisma');

const USER_ID = 30;
const DOCTOR_ID = 5;
const APPOINTMENT_ID = 25;

const transactionMock = {
  $queryRaw: jest.fn(),
  appointment: {
    findFirst: jest.fn(),
    update: jest.fn(),
  },
  appointmentStatusHistory: {
    create: jest.fn(),
  },
  auditLog: {
    create: jest.fn(),
  },
};

const cookie = `cc_session=${jwt.sign(
  { sid: 'doctor-dashboard-session', sub: String(USER_ID) },
  process.env.JWT_SECRET,
  {
    algorithm: 'HS256',
    issuer: 'chronocare-api',
    audience: 'chronocare-web',
    expiresIn: 3600,
  },
)}`;

function loggedInAs(role) {
  prisma.userSession.findUnique.mockResolvedValue({
    id: 99,
    userId: USER_ID,
    lastActivityAt: new Date(),
    expiresAt: new Date(Date.now() + 3600000),
    revokedAt: null,
    user: {
      id: USER_ID,
      fullName: 'Dr Kavindu Perera',
      email: 'doctor@example.com',
      isActive: true,
      emailVerifiedAt: new Date(),
      role: { code: role },
      patient: null,
      doctor: role === 'DOCTOR' ? { id: DOCTOR_ID } : null,
      receptionistClinics: [],
    },
  });
}

function appointmentRow(id, status, startsAt, extra = {}) {
  return {
    id,
    reference: `CC-2026-${String(id).padStart(6, '0')}`,
    status,
    reason: 'General consultation',
    serviceNameSnapshot: 'General Consultation',
    patient: {
      id: 12,
      mobileNumber: '0771234567',
      user: {
        fullName: 'Kasun Silva',
      },
    },
    consultationType: {
      id: 2,
      name: 'In-person',
    },
    lastTimeSlot: {
      startsAt: new Date(startsAt),
      endsAt: new Date(new Date(startsAt).getTime() + 30 * 60000),
      session: {
        doctorId: DOCTOR_ID,
        clinic: {
          id: 1,
          name: 'ChronoCare Colombo Central',
          address: '100 Fictional Avenue',
          city: 'Colombo',
        },
      },
    },
    ...extra,
  };
}

const get = (path) => request(app).get(`/api${path}`).set('Cookie', cookie);

const post = (path) =>
  request(app).post(`/api${path}`).set('Cookie', cookie).set('X-ChronoCare-Request', '1');

beforeEach(() => {
  jest.clearAllMocks();

  loggedInAs('DOCTOR');

  prisma.auditLog.create.mockResolvedValue({});
  prisma.doctor.findFirst.mockResolvedValue({ id: DOCTOR_ID });
  prisma.doctorClinic.findFirst.mockResolvedValue({ id: 10 });
  prisma.appointment.findMany.mockResolvedValue([]);
  prisma.appointment.count.mockResolvedValue(0);

  transactionMock.$queryRaw.mockResolvedValue([]);
  transactionMock.appointment.findFirst.mockResolvedValue({
    id: APPOINTMENT_ID,
    status: 'Confirmed',
    timeSlotId: 50,
    lastTimeSlot: {
      startsAt: new Date('2026-11-25T03:30:00.000Z'),
    },
  });
  transactionMock.appointment.update.mockResolvedValue({});
  transactionMock.appointmentStatusHistory.create.mockResolvedValue({});
  transactionMock.auditLog.create.mockResolvedValue({});

  prisma.$transaction.mockImplementation(async (callback) => callback(transactionMock));
});

describe('GET /api/doctors/me/dashboard', () => {
  it('returns the authenticated doctor dashboard', async () => {
    const res = await get('/doctors/me/dashboard');

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      date: expect.any(String),
      counts: {
        today: 0,
        thisWeek: 0,
      },
      todayAppointments: [],
      upcomingAppointments: [],
      filters: {
        from: null,
        to: null,
        clinicId: null,
      },
    });

    expect(prisma.doctor.findFirst).toHaveBeenCalledWith({
      where: {
        id: DOCTOR_ID,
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
  });

  it('returns only the permitted appointment details and dashboard counts', async () => {
    const row = appointmentRow(1, 'Confirmed', '2026-11-25T04:00:00.000Z');

    prisma.appointment.findMany.mockResolvedValue([row]);
    prisma.appointment.count.mockResolvedValueOnce(2).mockResolvedValueOnce(8);

    const res = await get('/doctors/me/dashboard');

    expect(res.status).toBe(200);
    expect(res.body.counts).toEqual({
      today: 2,
      thisWeek: 8,
    });

    expect(res.body.todayAppointments[0]).toMatchObject({
      id: 1,
      status: 'Confirmed',
      patient: {
        id: 12,
        name: 'Kasun Silva',
      },
      consultationType: {
        id: 2,
        name: 'In-person',
      },
      clinic: {
        id: 1,
        name: 'ChronoCare Colombo Central',
        city: 'Colombo',
      },
    });

    expect(res.body.todayAppointments[0].patient).not.toHaveProperty('mobileNumber');
    expect(res.body.todayAppointments[0]).not.toHaveProperty('reason');

    expect(res.body.upcomingAppointments[0].id).toBe(1);
  });

  it('restricts both appointment queries to the authenticated doctor', async () => {
    await get('/doctors/me/dashboard');

    expect(prisma.appointment.findMany).toHaveBeenCalledTimes(2);

    for (const [args] of prisma.appointment.findMany.mock.calls) {
      expect(args.where.lastTimeSlot.is.session.is.doctorId).toBe(DOCTOR_ID);
    }

    for (const [args] of prisma.appointment.count.mock.calls) {
      expect(args.where.lastTimeSlot.is.session.is.doctorId).toBe(DOCTOR_ID);
    }
  });

  it('requires confirmed bookings in both appointment lists and both counts', async () => {
    await get('/doctors/me/dashboard');

    expect(prisma.appointment.findMany).toHaveBeenCalledTimes(2);
    expect(prisma.appointment.count).toHaveBeenCalledTimes(2);

    for (const [args] of prisma.appointment.findMany.mock.calls) {
      expect(args.where.confirmedAt).toEqual({
        not: null,
      });
    }

    for (const [args] of prisma.appointment.count.mock.calls) {
      expect(args.where.confirmedAt).toEqual({
        not: null,
      });
    }
  });

  it('orders both appointment lists by their start time, earliest first', async () => {
    await get('/doctors/me/dashboard');

    for (const [args] of prisma.appointment.findMany.mock.calls) {
      expect(args.orderBy).toEqual({
        lastTimeSlot: {
          startsAt: 'asc',
        },
      });
    }
  });

  it('applies the requested date range and associated clinic filter', async () => {
    const res = await get('/doctors/me/dashboard?from=2026-11-25&to=2026-11-27&clinicId=2');

    expect(res.status).toBe(200);

    expect(prisma.doctorClinic.findFirst).toHaveBeenCalledWith({
      where: {
        doctorId: DOCTOR_ID,
        clinicId: 2,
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

    expect(res.body.filters).toEqual({
      from: '2026-11-25',
      to: '2026-11-27',
      clinicId: 2,
    });

    const upcomingQuery = prisma.appointment.findMany.mock.calls[1][0];

    expect(upcomingQuery.where.lastTimeSlot.is.session.is).toMatchObject({
      doctorId: DOCTOR_ID,
      clinicId: 2,
    });

    expect(upcomingQuery.where.lastTimeSlot.is.startsAt.gte).toBeInstanceOf(Date);
    expect(upcomingQuery.where.lastTimeSlot.is.startsAt.lt).toBeInstanceOf(Date);
  });

  it('rejects a clinic that is not associated with the doctor', async () => {
    prisma.doctorClinic.findFirst.mockResolvedValue(null);

    const res = await get('/doctors/me/dashboard?clinicId=99');

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('DOCTOR_CLINIC_NOT_AVAILABLE');
    expect(prisma.appointment.findMany).not.toHaveBeenCalled();
  });

  it('rejects invalid date ranges', async () => {
    const res = await get('/doctors/me/dashboard?from=2026-11-30&to=2026-11-25');

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_DATE_RANGE');
    expect(prisma.appointment.findMany).not.toHaveBeenCalled();
  });

  it('does not allow a client to supply another doctor ID', async () => {
    const res = await get('/doctors/me/dashboard?doctorId=999');

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(prisma.appointment.findMany).not.toHaveBeenCalled();
  });

  it('does not select or return mobile numbers, visit reasons or consultation notes', async () => {
    prisma.appointment.findMany.mockResolvedValue([
      appointmentRow(1, 'Completed', '2026-11-25T04:00:00.000Z', {
        consultationNote: 'Confidential clinical notes',
      }),
    ]);

    const res = await get('/doctors/me/dashboard');

    expect(res.status).toBe(200);

    for (const appointment of res.body.todayAppointments) {
      expect(appointment).not.toHaveProperty('reason');
      expect(appointment).not.toHaveProperty('consultationNote');
      expect(appointment.patient).not.toHaveProperty('mobileNumber');
    }

    for (const [args] of prisma.appointment.findMany.mock.calls) {
      expect(args.select).toBeDefined();
      expect(args.select).not.toHaveProperty('reason');
      expect(args.select).not.toHaveProperty('consultationNote');
      expect(args.select.patient.select).not.toHaveProperty('mobileNumber');
    }
  });

  it('requires authentication', async () => {
    const res = await request(app).get('/api/doctors/me/dashboard');

    expect(res.status).toBe(401);
  });

  it('allows doctors but refuses patients', async () => {
    const doctorRes = await get('/doctors/me/dashboard');
    expect(doctorRes.status).toBe(200);

    loggedInAs('PATIENT');

    const patientRes = await get('/doctors/me/dashboard');
    expect(patientRes.status).toBe(403);
  });
});

describe('POST /api/doctors/me/appointments/:appointmentId/complete', () => {
  it('allows a doctor to complete their own started appointment', async () => {
    const res = await post(`/doctors/me/appointments/${APPOINTMENT_ID}/complete`);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      success: true,
      data: {
        id: APPOINTMENT_ID,
        status: 'Completed',
      },
    });

    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(transactionMock.appointment.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: APPOINTMENT_ID,
          lastTimeSlot: {
            is: {
              session: {
                is: {
                  doctorId: DOCTOR_ID,
                },
              },
            },
          },
        },
      }),
    );

    expect(transactionMock.appointment.update).toHaveBeenCalledWith({
      where: {
        id: APPOINTMENT_ID,
      },
      data: {
        status: 'Completed',
      },
    });
  });

  it('requires authentication', async () => {
    const res = await request(app)
      .post(`/api/doctors/me/appointments/${APPOINTMENT_ID}/complete`)
      .set('X-ChronoCare-Request', '1');

    expect(res.status).toBe(401);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('allows doctors but refuses patients', async () => {
    const doctorRes = await post(`/doctors/me/appointments/${APPOINTMENT_ID}/complete`);

    expect(doctorRes.status).toBe(200);

    loggedInAs('PATIENT');

    const patientRes = await post(`/doctors/me/appointments/${APPOINTMENT_ID}/complete`);

    expect(patientRes.status).toBe(403);
  });

  it('rejects an invalid appointment ID', async () => {
    const res = await post('/doctors/me/appointments/invalid/complete');

    expect(res.status).toBe(400);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('returns 404 when the appointment is not owned by the doctor', async () => {
    transactionMock.appointment.findFirst.mockResolvedValue(null);

    const res = await post(`/doctors/me/appointments/${APPOINTMENT_ID}/complete`);

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('APPOINTMENT_NOT_FOUND');
    expect(transactionMock.appointment.update).not.toHaveBeenCalled();
  });

  it('returns the service error when the appointment cannot be completed', async () => {
    transactionMock.appointment.findFirst.mockResolvedValue({
      id: APPOINTMENT_ID,
      status: 'Cancelled',
      timeSlotId: 50,
      lastTimeSlot: {
        startsAt: new Date('2026-11-25T03:30:00.000Z'),
      },
    });

    const res = await post(`/doctors/me/appointments/${APPOINTMENT_ID}/complete`);

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('APPOINTMENT_NOT_COMPLETABLE');
    expect(transactionMock.appointment.update).not.toHaveBeenCalled();
  });
});
