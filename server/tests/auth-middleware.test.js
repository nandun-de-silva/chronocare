// requireAuth and requireRole (CC-34). Design: CC-30 3.3, 3.4 and 5.2.
// The database is a fake; the session cookie is made the same way login makes it.
const express = require('express');
const request = require('supertest');
const jwt = require('jsonwebtoken');

jest.mock('../src/lib/prisma', () => ({
  userSession: { findUnique: jest.fn(), update: jest.fn(), updateMany: jest.fn() },
  auditLog: { create: jest.fn() },
}));

const app = require('../src/app');
const prisma = require('../src/lib/prisma');
const audit = require('../src/lib/audit');
const { requireAuth } = require('../src/middleware/auth');
const errorHandler = require('../src/middleware/errorHandler');
const { hashToken } = require('../src/lib/session');

// A cookie exactly like the one login sets (CC-30 3.2).
const SID = 'test-session-token';
const cookie = `cc_session=${jwt.sign({ sid: SID, sub: '7' }, process.env.JWT_SECRET, {
  algorithm: 'HS256',
  issuer: 'chronocare-api',
  audience: 'chronocare-web',
  expiresIn: 3600,
})}`;

// The session row for user 7 with the given role.
const sessionFor = (role, extra = {}) => ({
  id: 99,
  userId: 7,
  lastActivityAt: new Date(),
  expiresAt: new Date(Date.now() + 60 * 60 * 1000),
  revokedAt: null,
  user: {
    id: 7,
    fullName: 'Test User',
    email: 'test@example.com',
    isActive: true,
    emailVerifiedAt: null,
    role: { code: role },
    patient: role === 'PATIENT' ? { id: 3 } : null,
    doctor: role === 'DOCTOR' ? { id: 5 } : null,
    receptionistClinics: role === 'RECEPTIONIST' ? [{ clinicId: 1 }, { clinicId: 2 }] : [],
  },
  ...extra,
});

const status = () => request(app).get('/api/admin/system-status').set('Cookie', cookie);

beforeEach(() => {
  jest.clearAllMocks();
  prisma.auditLog.create.mockResolvedValue({});
});

describe('requireAuth', () => {
  // A tiny app that shows req.user, so the mapping can be checked directly.
  const probe = express();
  probe.use(require('cookie-parser')());
  probe.get('/whoami', requireAuth, (req, res) => res.json(req.user));
  probe.use(errorHandler);

  it('answers 401 without a cookie', async () => {
    const res = await request(probe).get('/whoami');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('NOT_AUTHENTICATED');
  });

  it('finds the session by the hash of the token in the cookie', async () => {
    prisma.userSession.findUnique.mockResolvedValue(sessionFor('PATIENT'));
    await request(probe).get('/whoami').set('Cookie', cookie);
    expect(prisma.userSession.findUnique.mock.calls[0][0].where).toEqual({
      tokenHash: hashToken(SID),
    });
  });

  it('sets the profile IDs that ownership checks need (patientId, not userId)', async () => {
    prisma.userSession.findUnique.mockResolvedValue(sessionFor('PATIENT'));
    const res = await request(probe).get('/whoami').set('Cookie', cookie);
    expect(res.body).toMatchObject({ userId: 7, role: 'PATIENT', patientId: 3, doctorId: null });
  });

  it('gives a doctor their doctorId and a receptionist their clinics', async () => {
    prisma.userSession.findUnique.mockResolvedValue(sessionFor('DOCTOR'));
    expect((await request(probe).get('/whoami').set('Cookie', cookie)).body).toMatchObject({
      doctorId: 5,
      patientId: null,
    });

    prisma.userSession.findUnique.mockResolvedValue(sessionFor('RECEPTIONIST'));
    expect((await request(probe).get('/whoami').set('Cookie', cookie)).body.clinicIds).toEqual([
      1, 2,
    ]);
  });

  it('refuses a revoked session (an old cookie after logout or a role change)', async () => {
    prisma.userSession.findUnique.mockResolvedValue(sessionFor('ADMIN', { revokedAt: new Date() }));
    expect((await status()).status).toBe(401);
  });
});

describe('requireRole', () => {
  it('lets an administrator in and marks the answer as session activity', async () => {
    prisma.userSession.findUnique.mockResolvedValue(sessionFor('ADMIN'));

    const res = await status();

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('auditFailures');
    expect(res.headers['x-session-active']).toBe('1');
  });

  it.each(['PATIENT', 'DOCTOR', 'RECEPTIONIST'])(
    'refuses a %s with 403 and audits ACCESS_DENIED',
    async (role) => {
      prisma.userSession.findUnique.mockResolvedValue(sessionFor(role));

      const res = await status();

      expect(res.status).toBe(403);
      expect(res.body.error).toEqual({ code: 'ACCESS_DENIED', message: 'Access denied.' });
      expect(prisma.auditLog.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          action: 'ACCESS_DENIED',
          userId: 7,
          recordType: 'Route',
          recordId: 'GET /api/admin/system-status',
        }),
      });
    },
  );

  it('still refuses with 403 when the audit write fails', async () => {
    prisma.userSession.findUnique.mockResolvedValue(sessionFor('PATIENT'));
    const spy = jest.spyOn(audit, 'record').mockRejectedValueOnce(new Error('database down'));

    const res = await status();

    expect(spy).toHaveBeenCalledWith('ACCESS_DENIED', expect.any(Object));
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('ACCESS_DENIED');
    spy.mockRestore();
  });

  it('reads the role from the database on every request, not from the cookie', async () => {
    // Same cookie twice; an administrator changes the role in between (SEC-AC-04).
    prisma.userSession.findUnique
      .mockResolvedValueOnce(sessionFor('ADMIN'))
      .mockResolvedValueOnce(sessionFor('PATIENT'));

    expect((await status()).status).toBe(200);
    expect((await status()).status).toBe(403);
  });
});
