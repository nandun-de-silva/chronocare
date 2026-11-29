// Reception routes (CC-54): who may use them, the clinic scope in the queries, and the
// input rules. The database is a fake; the workflows are tested on real MySQL in
// tests/integration/reception.int.test.js.
const request = require('supertest');
const jwt = require('jsonwebtoken');

jest.mock('../src/lib/prisma', () => ({
  userSession: { findUnique: jest.fn(), update: jest.fn() },
  auditLog: { create: jest.fn() },
  appointment: { findMany: jest.fn(), findFirst: jest.fn() },
  clinic: { findMany: jest.fn() },
  doctor: { findMany: jest.fn() },
  patient: { findMany: jest.fn() },
  supportRequest: { count: jest.fn() },
  session: { findMany: jest.fn() },
  $transaction: jest.fn(),
}));

const app = require('../src/app');
const prisma = require('../src/lib/prisma');

const USER_ID = 60;
const cookie = `cc_session=${jwt.sign({ sid: 's', sub: String(USER_ID) }, process.env.JWT_SECRET, { algorithm: 'HS256', issuer: 'chronocare-api', audience: 'chronocare-web', expiresIn: 3600 })}`;

function loggedInAs(role, clinicIds = []) {
  prisma.userSession.findUnique.mockResolvedValue({
    id: 99,
    userId: USER_ID,
    lastActivityAt: new Date(),
    expiresAt: new Date(Date.now() + 3600000),
    revokedAt: null,
    user: {
      id: USER_ID,
      fullName: 'Reception Desk',
      email: 'desk@example.com',
      isActive: true,
      emailVerifiedAt: new Date(),
      role: { code: role },
      patient: role === 'PATIENT' ? { id: 12 } : null,
      doctor: role === 'DOCTOR' ? { id: 4 } : null,
      receptionistClinics: clinicIds.map((clinicId) => ({ clinicId })),
    },
  });
}

const call = (method, path, body) => {
  const r = request(app)[method](`/api${path}`).set('Cookie', cookie);
  if (method !== 'get') r.set('X-ChronoCare-Request', '1');
  return body ? r.send(body) : r;
};

beforeEach(() => {
  jest.clearAllMocks();
  for (const m of ['appointment', 'clinic', 'doctor', 'patient', 'session']) {
    prisma[m].findMany.mockResolvedValue([]);
  }
  prisma.supportRequest.count.mockResolvedValue(2);
});

describe('receptionists only (FR-REC-14)', () => {
  it.each(['PATIENT', 'DOCTOR', 'ADMIN'])('%s gets 403 on the reception routes', async (role) => {
    loggedInAs(role);
    const answers = await Promise.all([
      call('get', '/reception/day'),
      call('get', '/reception/patients?q=Kamala'),
      call('post', '/reception/appointments', {}),
    ]);
    expect(answers.map((r) => r.status)).toEqual([403, 403, 403]);
  });

  it('a receptionist cannot use administrator or doctor schedule routes (FR-REC-11, CC-16 D-01)', async () => {
    loggedInAs('RECEPTIONIST', [1]);
    const answers = await Promise.all([
      call('post', '/admin/sessions', {}),
      call('patch', '/admin/sessions/5', {}),
      call('post', '/doctors/me/sessions', {}),
      call('get', '/admin/users'),
    ]);
    expect(answers.map((r) => r.status)).toEqual([403, 403, 403, 403]);
  });
});

describe('the day view (FR-REC-01, 02)', () => {
  it("is limited to the receptionist's clinics and never shows Pending holds", async () => {
    loggedInAs('RECEPTIONIST', [3, 4]);
    const res = await call('get', '/reception/day?date=2026-11-27&status=Confirmed');
    expect(res.status).toBe(200);
    expect(res.body.openSupportRequests).toBe(2);
    const { where } = prisma.appointment.findMany.mock.calls[0][0];
    expect(where.confirmedAt).toEqual({ not: null });
    expect(where.status).toBe('Confirmed');
    expect(where.lastTimeSlot.is.session.is.clinicId).toEqual({ in: [3, 4] });
  });

  it("another clinic's filter answers 404", async () => {
    loggedInAs('RECEPTIONIST', [3]);
    expect((await call('get', '/reception/day?clinicId=9')).status).toBe(404);
  });
});

describe('input rules', () => {
  it('search needs at least 2 characters', async () => {
    loggedInAs('RECEPTIONIST', [3]);
    expect((await call('get', '/reception/patients?q=a')).status).toBe(400);
  });

  it('walk-in: the same formats as registration, consent, and no extra fields', async () => {
    loggedInAs('RECEPTIONIST', [3]);
    const base = {
      fullName: 'Walk In',
      email: 'walk@example.com',
      mobileNumber: '0771234567',
      nicNumber: '199012345678',
      privacyConsent: true,
    };
    const answers = await Promise.all([
      call('post', '/reception/patients/walk-in', { ...base, privacyConsent: false }),
      call('post', '/reception/patients/walk-in', { ...base, nicNumber: undefined }),
      call('post', '/reception/patients/walk-in', { ...base, mobileNumber: '12345' }),
      call('post', '/reception/patients/walk-in', { ...base, role: 'ADMIN' }),
      call('post', '/reception/patients/walk-in', { ...base, password: 'x'.repeat(20) }),
    ]);
    expect(answers.map((r) => r.status)).toEqual([400, 400, 400, 400, 400]);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('booking needs patient, slot, service and consultation type; a clinicId is refused', async () => {
    loggedInAs('RECEPTIONIST', [3]);
    const res = await call('post', '/reception/appointments', {
      patientId: 1,
      timeSlotId: 2,
      serviceId: 3,
      consultationTypeId: 4,
      clinicId: 9,
    });
    expect(res.status).toBe(400);
  });
});
