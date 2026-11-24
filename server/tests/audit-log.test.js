// Audit log view, admin rate limits and retention (CC-57). The database is a fake.
const request = require('supertest');
const jwt = require('jsonwebtoken');

jest.mock('../src/lib/prisma', () => ({
  userSession: { findUnique: jest.fn(), update: jest.fn() },
  auditLog: { create: jest.fn(), count: jest.fn(), findMany: jest.fn() },
}));

const app = require('../src/app');
const prisma = require('../src/lib/prisma');
const { LIMITS } = require('../src/middleware/rateLimit');
const { buildWhere } = require('../src/services/audit-log.service');
const { applyAuditRetention, cleanUpOldRows } = require('../src/services/retention.service');

const cookie = `cc_session=${jwt.sign({ sid: 'admin-session', sub: '7' }, process.env.JWT_SECRET, {
  algorithm: 'HS256',
  issuer: 'chronocare-api',
  audience: 'chronocare-web',
  expiresIn: 3600,
})}`;

function loggedInAs(role) {
  prisma.userSession.findUnique.mockResolvedValue({
    id: 99,
    userId: 7,
    lastActivityAt: new Date(),
    expiresAt: new Date(Date.now() + 3600000),
    revokedAt: null,
    user: {
      id: 7,
      fullName: 'Admin User',
      email: 'admin@example.com',
      isActive: true,
      emailVerifiedAt: new Date(),
      role: { code: role },
      patient: null,
      doctor: null,
      receptionistClinics: [],
    },
  });
}

const get = (query = '') => request(app).get(`/api/admin/audit-log${query}`).set('Cookie', cookie);

beforeEach(() => {
  jest.resetAllMocks();
  loggedInAs('ADMIN');
  prisma.userSession.update.mockResolvedValue({});
  prisma.auditLog.create.mockResolvedValue({});
  prisma.auditLog.count.mockResolvedValue(1);
  prisma.auditLog.findMany.mockImplementation(async ({ distinct }) =>
    distinct
      ? [{ action: 'ROLE_CHANGED' }]
      : [
          {
            id: 12n,
            createdAt: new Date('2026-11-24T04:00:00.000Z'),
            action: 'ROLE_CHANGED',
            recordType: 'User',
            recordId: '42',
            ipAddress: '203.0.113.10',
            actor: { email: 'admin@example.com' },
          },
        ],
  );
});

describe('GET /api/admin/audit-log', () => {
  it('returns newest first, with the BigInt id as text', async () => {
    const res = await get();
    expect(res.status).toBe(200);
    expect(res.body.entries[0]).toMatchObject({ id: '12', user: 'admin@example.com' });
    expect(res.body.actions).toEqual(['ROLE_CHANGED']);
    const query = prisma.auditLog.findMany.mock.calls.find(([q]) => !q.distinct)[0];
    expect(query.orderBy).toEqual([{ createdAt: 'desc' }, { id: 'desc' }]);
  });

  it('never selects anything beyond the agreed fields', async () => {
    await get();
    const query = prisma.auditLog.findMany.mock.calls.find(([q]) => !q.distinct)[0];
    expect(Object.keys(query.select).sort()).toEqual([
      'action',
      'actor',
      'createdAt',
      'id',
      'ipAddress',
      'recordId',
      'recordType',
    ]);
    expect(query.select.actor).toEqual({ select: { email: true } });
  });

  it.each(['RECEPTIONIST', 'DOCTOR', 'PATIENT'])('refuses a %s with 403', async (role) => {
    loggedInAs(role);
    expect((await get()).status).toBe(403);
  });

  it.each(['?from=2026-02-31', '?action=drop%20table', '?page=0', '?unknown=1'])(
    'refuses the bad query %s',
    async (query) => {
      expect((await get(query)).status).toBe(400);
    },
  );

  it('refuses a start date after the end date', async () => {
    expect((await get('?from=2026-11-25&to=2026-11-24')).status).toBe(400);
  });

  it.each(['put', 'patch', 'delete'])('has no %s route', async (method) => {
    const res = await request(app)
      [method]('/api/admin/audit-log/1')
      .set('Cookie', cookie)
      .set('X-ChronoCare-Request', '1')
      .send({});
    expect(res.status).toBe(404);
  });

  it('uses whole Sri Lanka days for the date filter', () => {
    const where = buildWhere({ from: '2026-11-24', to: '2026-11-24' });
    expect(where.createdAt.gte.toISOString()).toBe('2026-11-23T18:30:00.000Z');
    expect(where.createdAt.lt.toISOString()).toBe('2026-11-24T18:30:00.000Z');
  });
});

describe('rate limits', () => {
  it('limits sensitive admin actions as in CC-30 section 7', () => {
    expect(LIMITS.adminAccountAction).toEqual({ windowMs: 3600000, limit: 10 });
    expect(LIMITS.adminAccountTarget).toEqual({ windowMs: 3600000, limit: 3 });
  });
});

describe('retention', () => {
  const NOW = new Date('2026-11-24T00:00:00.000Z');
  const fakeDb = () => ({
    $transaction: jest.fn((operations) => Promise.all(operations)),
    auditLog: {
      updateMany: jest.fn(async () => ({ count: 2 })),
      deleteMany: jest.fn(async () => ({ count: 1 })),
    },
    userSession: { deleteMany: jest.fn(async () => ({ count: 3 })) },
    accountToken: { deleteMany: jest.fn(async () => ({ count: 4 })) },
    privacyConsent: { updateMany: jest.fn(async () => ({ count: 5 })) },
  });

  it('clears audit IPs after 12 months and deletes rows after 2 years', async () => {
    const db = fakeDb();
    expect(await applyAuditRetention(db, NOW)).toEqual({ cleared: 2, deleted: 1 });
    const update = db.auditLog.updateMany.mock.calls[0][0];
    expect(update.data).toEqual({ ipAddress: null });
    expect(update.where.createdAt.lt.toISOString()).toBe('2025-11-24T00:00:00.000Z');
    expect(db.auditLog.deleteMany.mock.calls[0][0].where.createdAt.lt.toISOString()).toBe(
      '2024-11-24T00:00:00.000Z',
    );
  });

  it('removes sessions and tokens only after 30 days', async () => {
    const db = fakeDb();
    expect(await cleanUpOldRows(db, NOW)).toEqual({ sessions: 3, tokens: 4, consents: 5 });
    const cutoff = '2026-10-25T00:00:00.000Z';
    const sessions = db.userSession.deleteMany.mock.calls[0][0].where.OR;
    expect(sessions[0].revokedAt.lt.toISOString()).toBe(cutoff);
    expect(sessions[1].expiresAt.lt.toISOString()).toBe(cutoff);
    expect(db.privacyConsent.updateMany.mock.calls[0][0].data).toEqual({ ipAddress: null });
  });
});
