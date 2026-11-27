// Staff support routes and the public help page (CC-52). The database is a fake; the
// rules themselves are tested on real MySQL in tests/integration/support-staff.int.test.js.
const request = require('supertest');
const jwt = require('jsonwebtoken');

jest.mock('../src/lib/prisma', () => ({
  userSession: { findUnique: jest.fn(), update: jest.fn() },
  auditLog: { create: jest.fn() },
  supportRequest: { findMany: jest.fn(), count: jest.fn(), findFirst: jest.fn() },
  faqEntry: { findMany: jest.fn() },
  clinic: { findMany: jest.fn() },
  $transaction: jest.fn(),
}));

const app = require('../src/app');
const prisma = require('../src/lib/prisma');

const USER_ID = 50;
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
      fullName: 'Staff Member',
      email: 'staff@example.com',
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
  prisma.supportRequest.findMany.mockResolvedValue([]);
  prisma.supportRequest.count.mockResolvedValue(0);
});

describe('who may use the staff routes', () => {
  it.each(['PATIENT', 'DOCTOR'])(
    '%s gets 403 on the staff list and status change',
    async (role) => {
      loggedInAs(role);
      const answers = await Promise.all([
        call('get', '/support/staff/requests'),
        call('get', '/support/staff/requests/1'),
        call('patch', '/support/requests/1/status', { status: 'RESOLVED' }),
      ]);
      expect(answers.map((r) => r.status)).toEqual([403, 403, 403]);
    },
  );

  it('a doctor cannot reply; only a receptionist can escalate; only a patient can reopen', async () => {
    loggedInAs('DOCTOR');
    expect((await call('post', '/support/requests/1/replies', { message: 'x' })).status).toBe(403);
    loggedInAs('ADMIN');
    expect((await call('post', '/support/requests/1/escalate')).status).toBe(403);
    expect((await call('post', '/support/requests/1/reopen')).status).toBe(403);
  });
});

describe('the staff list (FR-SUP-06)', () => {
  it("a receptionist's list is limited to their clinics, with the filters", async () => {
    loggedInAs('RECEPTIONIST', [3, 4]);
    const res = await call('get', '/support/staff/requests?status=OPEN&type=COMPLAINT');
    expect(res.status).toBe(200);
    expect(prisma.supportRequest.findMany.mock.calls[0][0].where).toEqual({
      clinicId: { in: [3, 4] },
      status: 'OPEN',
      type: 'COMPLAINT',
    });
  });

  it('an administrator sees all; the escalated filter narrows it', async () => {
    loggedInAs('ADMIN');
    await call('get', '/support/staff/requests?escalated=true');
    expect(prisma.supportRequest.findMany.mock.calls[0][0].where).toEqual({
      escalatedAt: { not: null },
    });
  });

  it('refuses an unknown filter value or field', async () => {
    loggedInAs('ADMIN');
    expect((await call('get', '/support/staff/requests?status=DONE')).status).toBe(400);
    expect((await call('get', '/support/staff/requests?clinicId=9')).status).toBe(400);
  });
});

describe('validation', () => {
  it('an empty reply or an unknown status is refused before the database', async () => {
    loggedInAs('RECEPTIONIST', [3]);
    expect((await call('post', '/support/requests/1/replies', { message: ' ' })).status).toBe(400);
    expect((await call('patch', '/support/requests/1/status', { status: 'DONE' })).status).toBe(
      400,
    );
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });
});

describe('help page (FR-SUP-12)', () => {
  it('is open without a login', async () => {
    prisma.faqEntry.findMany.mockResolvedValue([{ id: 1, question: 'Q', answer: 'A' }]);
    prisma.clinic.findMany.mockResolvedValue([]);
    const res = await request(app).get('/api/faqs');
    expect(res.status).toBe(200);
    expect(res.body.data.faqs).toHaveLength(1);
    expect(prisma.faqEntry.findMany.mock.calls[0][0].where).toEqual({ isActive: true });
  });
});
