// The patient dashboard and own appointments (CC-51, UC-11, UC-19; CC-5 FR-PDASH-01 to 10).
// The database is a fake, so these tests check what the API asks the database for (the
// ownership and ordering rules live in the where and orderBy objects) and what it sends back.
const request = require('supertest');
const jwt = require('jsonwebtoken');

jest.mock('../src/lib/prisma', () => ({
  userSession: { findUnique: jest.fn(), update: jest.fn() },
  auditLog: { create: jest.fn() },
  appointment: { findMany: jest.fn(), findFirst: jest.fn(), count: jest.fn() },
  notification: { findMany: jest.fn(), count: jest.fn() },
  service: { findMany: jest.fn() },
}));

const app = require('../src/app');
const prisma = require('../src/lib/prisma');
const { previousWhere, upcomingWhere } = require('../src/services/patient-dashboard.service');

const USER_ID = 30;
const PATIENT_ID = 12;
const cookie = `cc_session=${jwt.sign({ sid: 'patient-session', sub: String(USER_ID) }, process.env.JWT_SECRET, { algorithm: 'HS256', issuer: 'chronocare-api', audience: 'chronocare-web', expiresIn: 3600 })}`;

function loggedInAs(role) {
  prisma.userSession.findUnique.mockResolvedValue({
    id: 99,
    userId: USER_ID,
    lastActivityAt: new Date(),
    expiresAt: new Date(Date.now() + 3600000),
    revokedAt: null,
    user: {
      id: USER_ID,
      fullName: 'Kasun Silva',
      email: 'kasun@example.com',
      isActive: true,
      emailVerifiedAt: new Date(),
      role: { code: role },
      patient: role === 'PATIENT' ? { id: PATIENT_ID } : null,
      doctor: role === 'DOCTOR' ? { id: 4 } : null,
      receptionistClinics: [],
    },
  });
}

// An appointment row as the service selects it.
function appointmentRow(id, status, startsAt, extra = {}) {
  return {
    id,
    reference: `CC-2026-${String(id).padStart(6, '0')}`,
    status,
    serviceNameSnapshot: 'General Consultation',
    feeSnapshot: '2500.00',
    reason: null,
    cancelledAt: null,
    cancellationReason: null,
    consultationType: { name: 'In-person' },
    lastTimeSlot: {
      startsAt: new Date(startsAt),
      endsAt: new Date(new Date(startsAt).getTime() + 30 * 60000),
      session: {
        clinic: {
          id: 1,
          name: 'ChronoCare Colombo Central',
          address: '100 Fictional Avenue',
          city: 'Colombo',
          phoneNumber: '0110000000',
        },
        doctor: {
          id: 5,
          user: { fullName: 'Dr. Kavindu Perera' },
          specialisation: { name: 'Cardiology' },
        },
      },
    },
    ...extra,
  };
}

const get = (path) => request(app).get(`/api${path}`).set('Cookie', cookie);

beforeEach(() => {
  jest.clearAllMocks();
  loggedInAs('PATIENT');
  prisma.appointment.findMany.mockResolvedValue([]);
  prisma.appointment.count.mockResolvedValue(0);
  prisma.notification.findMany.mockResolvedValue([]);
  prisma.notification.count.mockResolvedValue(0);
  prisma.service.findMany.mockResolvedValue([]);
});

describe('which appointments count as upcoming or previous', () => {
  const NOW = new Date('2026-11-24T10:00:00.000Z');

  it('upcoming: own, still active (Pending, Confirmed, Rescheduled) and not started', () => {
    expect(upcomingWhere(PATIENT_ID, NOW)).toEqual({
      patientId: PATIENT_ID,
      status: { in: ['Pending', 'Confirmed', 'Rescheduled'] },
      lastTimeSlot: { is: { startsAt: { gt: NOW } } },
    });
  });

  it('previous: own, and either Cancelled/Completed or already started', () => {
    expect(previousWhere(PATIENT_ID, NOW)).toEqual({
      patientId: PATIENT_ID,
      OR: [
        { status: { notIn: ['Pending', 'Confirmed', 'Rescheduled'] } },
        { lastTimeSlot: { is: { startsAt: { lte: NOW } } } },
      ],
    });
  });
});

describe('GET /api/patients/me/dashboard', () => {
  it('TC-PDASH-02 TC-PDASH-03 lists upcoming soonest first and previous most recent first (FR-PDASH-02, 03)', async () => {
    await get('/patients/me/dashboard');

    const [upcomingCall, previousCall] = prisma.appointment.findMany.mock.calls.map((c) => c[0]);
    expect(upcomingCall.orderBy).toEqual({ lastTimeSlot: { startsAt: 'asc' } });
    expect(upcomingCall.where.status).toEqual({ in: ['Pending', 'Confirmed', 'Rescheduled'] });
    expect(previousCall.orderBy).toEqual({ lastTimeSlot: { startsAt: 'desc' } });
    expect(previousCall.where.OR).toBeDefined();
  });

  it('only ever asks for the logged-in patient’s own data (FR-RBAC-06)', async () => {
    await get('/patients/me/dashboard?patientId=1');

    for (const [args] of prisma.appointment.findMany.mock.calls) {
      expect(args.where.patientId).toBe(PATIENT_ID);
    }
    for (const [args] of prisma.appointment.count.mock.calls) {
      expect(args.where.patientId).toBe(PATIENT_ID);
    }
    for (const [args] of prisma.notification.findMany.mock.calls) {
      expect(args.where.userId).toBe(USER_ID);
    }
    expect(prisma.notification.count.mock.calls[0][0].where).toEqual({
      userId: USER_ID,
      channel: 'IN_APP',
      readAt: null,
    });
  });

  it('TC-PDASH-04 shows doctor, specialisation, clinic, date, time, consultation type and status (FR-PDASH-04)', async () => {
    prisma.appointment.findMany
      .mockResolvedValueOnce([appointmentRow(1, 'Confirmed', '2099-01-05T04:00:00.000Z')])
      .mockResolvedValueOnce([]);
    prisma.appointment.count.mockResolvedValue(1);

    const res = await get('/patients/me/dashboard');

    expect(res.status).toBe(200);
    expect(res.body.upcomingTotal).toBe(1);
    expect(res.body.upcoming[0]).toEqual({
      id: 1,
      reference: 'CC-2026-000001',
      status: 'Confirmed',
      startsAt: '2099-01-05T04:00:00.000Z',
      endsAt: '2099-01-05T04:30:00.000Z',
      doctor: { id: 5, name: 'Dr. Kavindu Perera', specialisation: 'Cardiology' },
      clinic: { id: 1, name: 'ChronoCare Colombo Central', city: 'Colombo' },
      consultationType: 'In-person',
      service: 'General Consultation',
    });
  });

  it.each(['Pending', 'Confirmed', 'Rescheduled', 'Cancelled', 'Completed'])(
    'TC-PDASH-05 passes the %s status through unchanged (FR-PDASH-05)',
    async (status) => {
      prisma.appointment.findMany
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([appointmentRow(2, status, '2026-01-05T04:00:00.000Z')]);

      const res = await get('/patients/me/dashboard');

      expect(res.body.previous[0].status).toBe(status);
    },
  );

  it('shows in-app notifications with the unread count, and active services (FR-PDASH-06, 07)', async () => {
    prisma.notification.findMany.mockResolvedValue([
      {
        id: 3,
        type: 'BOOKING_CONFIRMED',
        title: 'Booking confirmed',
        message: 'Appointment CC-2026-000001 is confirmed.',
        createdAt: new Date('2026-11-20T10:00:00.000Z'),
        readAt: null,
      },
    ]);
    prisma.notification.count.mockResolvedValue(1);
    prisma.service.findMany.mockResolvedValue([{ id: 7, name: 'ECG Consultation' }]);

    const res = await get('/patients/me/dashboard');

    expect(res.body.notifications.unread).toBe(1);
    expect(res.body.notifications.items[0]).toMatchObject({ id: 3, read: false });
    expect(prisma.notification.findMany.mock.calls[0][0].where.channel).toBe('IN_APP');
    expect(res.body.services).toEqual([{ id: 7, name: 'ECG Consultation' }]);
    expect(prisma.service.findMany.mock.calls[0][0].where).toEqual({ isActive: true });
  });

  it('never returns consultation notes', async () => {
    await get('/patients/me/dashboard');
    for (const [args] of prisma.appointment.findMany.mock.calls) {
      expect(args.select.consultationNote).toBeUndefined();
    }
  });

  it('TC-PDASH-01 needs a login and the patient role', async () => {
    expect((await request(app).get('/api/patients/me/dashboard')).status).toBe(401);
    loggedInAs('DOCTOR');
    expect((await get('/patients/me/dashboard')).status).toBe(403);
  });
});

describe('GET /api/patients/me/appointments', () => {
  it('pages through previous appointments, most recent first', async () => {
    prisma.appointment.count.mockResolvedValue(23);

    const res = await get('/patients/me/appointments?when=previous&page=3');

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ total: 23, page: 3, pageSize: 10 });
    const args = prisma.appointment.findMany.mock.calls[0][0];
    expect(args.skip).toBe(20);
    expect(args.orderBy).toEqual({ lastTimeSlot: { startsAt: 'desc' } });
    expect(args.where.patientId).toBe(PATIENT_ID);
  });

  it('shows upcoming by default', async () => {
    await get('/patients/me/appointments');
    const args = prisma.appointment.findMany.mock.calls[0][0];
    expect(args.orderBy).toEqual({ lastTimeSlot: { startsAt: 'asc' } });
  });

  it('refuses an unknown filter', async () => {
    expect((await get('/patients/me/appointments?when=all')).status).toBe(400);
    expect((await get('/patients/me/appointments?patientId=1')).status).toBe(400);
  });
});

describe('GET /api/patients/me/appointments/:appointmentId', () => {
  it('TC-PDASH-08 returns the full details of the patient’s own appointment (FR-PDASH-08)', async () => {
    prisma.appointment.findFirst.mockResolvedValue(
      appointmentRow(1, 'Confirmed', '2099-01-05T04:00:00.000Z', { reason: 'Chest pain' }),
    );

    const res = await get('/patients/me/appointments/1');

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      id: 1,
      fee: 2500,
      reason: 'Chest pain',
      upcoming: true,
      clinic: { address: '100 Fictional Avenue', phone: '0110000000' },
    });
    expect(prisma.appointment.findFirst.mock.calls[0][0].where).toEqual({
      id: 1,
      patientId: PATIENT_ID,
    });
  });

  it('TC-PDASH-08 marks a cancelled or past appointment as not upcoming', async () => {
    prisma.appointment.findFirst.mockResolvedValue(
      appointmentRow(2, 'Cancelled', '2099-01-05T04:00:00.000Z'),
    );
    expect((await get('/patients/me/appointments/2')).body.upcoming).toBe(false);
  });

  it('TC-PDASH-08 answers 404 for another patient’s appointment', async () => {
    // patientId is part of the query, so another patient's row is simply not found.
    prisma.appointment.findFirst.mockResolvedValue(null);

    const res = await get('/patients/me/appointments/77');

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  it('answers the same 404 for a malformed ID', async () => {
    const res = await get('/patients/me/appointments/abc');
    expect(res.status).toBe(404);
    expect(prisma.appointment.findFirst).not.toHaveBeenCalled();
  });
});
