// Login, logout and current user (CC-33). Design: CC-30 3 and 4.4, CC-74 UC-03/UC-04.
// The database is a fake, so no MySQL is needed. The lock-out SQL is checked on MySQL by hand.
const request = require('supertest');
const jwt = require('jsonwebtoken');

jest.mock('../src/lib/prisma', () => {
  const db = {
    user: { findUnique: jest.fn(), update: jest.fn() },
    userSession: {
      create: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
    },
    auditLog: { create: jest.fn() },
    notification: { findFirst: jest.fn(), create: jest.fn() },
    $executeRaw: jest.fn(),
  };
  db.$transaction = jest.fn((work) => work(db));
  return db;
});

const app = require('../src/app');
const prisma = require('../src/lib/prisma');
const { hashPassword } = require('../src/lib/password');
const { hashToken } = require('../src/lib/session');

const PASSWORD = 'green rice under the mango tree';
const WRONG = 'wrong password here';
const GENERIC = { error: { code: 'INVALID_CREDENTIALS', message: 'Incorrect email or password.' } };
let passwordHash;

const api = (method, path) => request(app)[method](path).set('X-ChronoCare-Request', '1');
const login = (body = { email: 'Nimal@Example.com', password: PASSWORD }) =>
  api('post', '/api/auth/login').send(body);

const activeUser = (extra = {}) => ({
  id: 7,
  passwordHash,
  isActive: true,
  lockedUntil: null,
  role: { code: 'PATIENT' },
  ...extra,
});

// What the database returns for a valid session of user 7.
const sessionRow = (extra = {}) => ({
  id: 99,
  userId: 7,
  lastActivityAt: new Date(),
  expiresAt: new Date(Date.now() + 60 * 60 * 1000),
  revokedAt: null,
  user: {
    id: 7,
    fullName: 'Nimal Perera',
    email: 'nimal@example.com',
    isActive: true,
    emailVerifiedAt: null,
    role: { code: 'PATIENT' },
    patient: { id: 3 },
    doctor: null,
    receptionistClinics: [],
  },
  ...extra,
});

const cookieFrom = (res) =>
  (res.headers['set-cookie'] || []).find((c) => c.startsWith('cc_session='));

async function loggedInCookie() {
  const res = await login();
  return cookieFrom(res).split(';')[0];
}

beforeAll(async () => {
  passwordHash = await hashPassword(PASSWORD);
});

beforeEach(() => {
  jest.clearAllMocks();
  prisma.user.findUnique.mockResolvedValue(activeUser());
  prisma.userSession.findUnique.mockResolvedValue(sessionRow());
  prisma.notification.findFirst.mockResolvedValue(null);
  prisma.auditLog.create.mockResolvedValue({});
});

describe('POST /api/auth/login', () => {
  it('logs in, sets a safe cookie, creates a session and resets the counter', async () => {
    const res = await login();

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ role: 'PATIENT' });
    expect(prisma.user.findUnique.mock.calls[0][0].where).toEqual({ email: 'nimal@example.com' });

    const cookie = cookieFrom(res);
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Lax/i);
    expect(cookie).toMatch(/Path=\/api/);
    expect(cookie).toMatch(/Max-Age=28800/); // 8 hours

    // The database keeps only the SHA-256 hash of the token that is in the cookie.
    const signed = decodeURIComponent(cookie.split(';')[0].split('=')[1]);
    const claims = jwt.decode(signed);
    const { data } = prisma.userSession.create.mock.calls[0][0];
    expect(claims.sub).toBe('7');
    expect(claims).not.toHaveProperty('role'); // the role is read from the database
    expect(data.tokenHash).toBe(hashToken(claims.sid));
    expect(data.tokenHash).not.toContain(claims.sid);

    expect(prisma.user.update).toHaveBeenCalledWith({
      where: { id: 7 },
      data: expect.objectContaining({ failedLoginCount: 0, lockedUntil: null }),
    });
    expect(prisma.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: 'LOGIN_SUCCESS', userId: 7 }),
    });
  });

  it('creates a different session on every login (SEC-SES-04)', async () => {
    await login();
    await login();
    const [a, b] = prisma.userSession.create.mock.calls.map((c) => c[0].data.tokenHash);
    expect(a).not.toBe(b);
  });

  it('counts a wrong password and gives the generic answer', async () => {
    prisma.user.findUnique
      .mockResolvedValueOnce(activeUser())
      .mockResolvedValueOnce({ failedLoginCount: 1, lockedUntil: null });

    const res = await login({ email: 'nimal@example.com', password: WRONG });

    expect(res.status).toBe(401);
    expect(res.body).toEqual(GENERIC);
    expect(prisma.$executeRaw).toHaveBeenCalledTimes(1);
    expect(prisma.userSession.create).not.toHaveBeenCalled();
    expect(cookieFrom(res)).toBeUndefined();
  });

  it('gives the same answer for an unknown email, with nothing counted', async () => {
    prisma.user.findUnique.mockResolvedValue(null);

    const res = await login({ email: 'nobody@example.com', password: PASSWORD });

    expect(res.status).toBe(401);
    expect(res.body).toEqual(GENERIC);
    expect(prisma.$executeRaw).not.toHaveBeenCalled();
    expect(prisma.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: 'LOGIN_FAILED', userId: null }),
    });
  });

  it('refuses a locked account even with the right password, without counting', async () => {
    prisma.user.findUnique.mockResolvedValue(
      activeUser({ lockedUntil: new Date(Date.now() + 5 * 60 * 1000) }),
    );

    const res = await login();

    expect(res.status).toBe(401);
    expect(res.body).toEqual(GENERIC);
    expect(prisma.$executeRaw).not.toHaveBeenCalled();
    expect(prisma.userSession.create).not.toHaveBeenCalled();
  });

  it('lets the user in again once the lock has ended', async () => {
    prisma.user.findUnique.mockResolvedValue(
      activeUser({ lockedUntil: new Date(Date.now() - 1000) }),
    );
    expect((await login()).status).toBe(200);
  });

  it('refuses a deactivated account with the same answer and does not count it', async () => {
    prisma.user.findUnique.mockResolvedValue(activeUser({ isActive: false }));

    const res = await login();

    expect(res.status).toBe(401);
    expect(res.body).toEqual(GENERIC);
    expect(prisma.$executeRaw).not.toHaveBeenCalled();
    expect(prisma.userSession.create).not.toHaveBeenCalled();
  });

  it('refuses an account whose password has not been set up yet', async () => {
    prisma.user.findUnique
      .mockResolvedValueOnce(activeUser({ passwordHash: null }))
      .mockResolvedValueOnce({ failedLoginCount: 1, lockedUntil: null });

    const res = await login();

    expect(res.status).toBe(401);
    expect(res.body).toEqual(GENERIC);
  });

  it('locks at the fifth failure, audits it and queues one lock-out email', async () => {
    prisma.user.findUnique
      .mockResolvedValueOnce(activeUser())
      .mockResolvedValueOnce({ failedLoginCount: 5, lockedUntil: new Date(Date.now() + 900000) });

    const res = await login({ email: 'nimal@example.com', password: WRONG });

    expect(res.status).toBe(401);
    expect(prisma.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: 'ACCOUNT_LOCKED', userId: 7 }),
    });
    const { data } = prisma.notification.create.mock.calls[0][0];
    expect(data).toMatchObject({ userId: 7, channel: 'EMAIL', status: 'PENDING' });
  });

  it('does not queue a second lock-out email within an hour', async () => {
    prisma.notification.findFirst.mockResolvedValue({ id: 1 });
    prisma.user.findUnique
      .mockResolvedValueOnce(activeUser())
      .mockResolvedValueOnce({ failedLoginCount: 5, lockedUntil: new Date(Date.now() + 900000) });

    await login({ email: 'nimal@example.com', password: WRONG });

    expect(prisma.notification.create).not.toHaveBeenCalled();
  });

  it('still logs the user in when the audit write fails (best effort)', async () => {
    prisma.auditLog.create.mockRejectedValue(new Error('database busy'));
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});

    const res = await login();

    expect(res.status).toBe(200);
    expect(spy).toHaveBeenCalledWith(expect.stringMatching(/^AUDIT_WRITE_FAILED LOGIN_SUCCESS/));
    spy.mockRestore();
  });

  it('refuses extra fields and an invalid email shape', async () => {
    expect((await login({ email: 'x@example.com', password: 'p', role: 'ADMIN' })).status).toBe(
      400,
    );
    expect((await login({ email: 'not-an-email', password: 'p' })).status).toBe(400);
  });
});

describe('GET /api/auth/me', () => {
  it('returns the logged-in user without any secret fields', async () => {
    const cookie = await loggedInCookie();

    const res = await api('get', '/api/auth/me').set('Cookie', cookie);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      user: {
        id: 7,
        fullName: 'Nimal Perera',
        email: 'nimal@example.com',
        role: 'PATIENT',
        emailVerified: false,
      },
    });
    const { sid } = jwt.decode(decodeURIComponent(cookie.split('=')[1]));
    expect(prisma.userSession.findUnique.mock.calls[0][0].where).toEqual({
      tokenHash: hashToken(sid),
    });
  });

  it('answers 401 without a cookie', async () => {
    const res = await api('get', '/api/auth/me');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('NOT_AUTHENTICATED');
  });

  it('refuses a forged or tampered cookie before any database read', async () => {
    const unsigned = jwt.sign({ sid: 'x', sub: '7' }, null, { algorithm: 'none' });
    const wrongKey = jwt.sign({ sid: 'x', sub: '7' }, 'another-secret-another-secret-123456', {
      issuer: 'chronocare-api',
      audience: 'chronocare-web',
    });

    for (const token of [unsigned, wrongKey, 'not-a-jwt']) {
      const res = await api('get', '/api/auth/me').set('Cookie', `cc_session=${token}`);
      expect(res.status).toBe(401);
    }
    expect(prisma.userSession.findUnique).not.toHaveBeenCalled();
  });

  it.each([
    ['revoked (logged out)', { revokedAt: new Date() }],
    ['idle for more than 30 minutes', { lastActivityAt: new Date(Date.now() - 31 * 60 * 1000) }],
    ['past its 8-hour limit', { expiresAt: new Date(Date.now() - 1000) }],
    ['for a deactivated user', { user: { ...sessionRow().user, isActive: false } }],
  ])('refuses a session that is %s', async (_name, change) => {
    const cookie = await loggedInCookie();
    prisma.userSession.findUnique.mockResolvedValue(sessionRow(change));

    const res = await api('get', '/api/auth/me').set('Cookie', cookie);

    expect(res.status).toBe(401);
  });

  it('ends an idle session on the server so it can never be used again', async () => {
    const cookie = await loggedInCookie();
    prisma.userSession.findUnique.mockResolvedValue(
      sessionRow({ lastActivityAt: new Date(Date.now() - 31 * 60 * 1000) }),
    );

    await api('get', '/api/auth/me').set('Cookie', cookie);

    expect(prisma.userSession.updateMany).toHaveBeenCalledWith({
      where: { id: 99, revokedAt: null },
      data: { revokedAt: expect.any(Date) },
    });
  });

  it('records activity at most once a minute', async () => {
    const cookie = await loggedInCookie();
    prisma.userSession.findUnique.mockResolvedValue(
      sessionRow({ lastActivityAt: new Date(Date.now() - 5 * 60 * 1000) }),
    );
    await api('get', '/api/auth/me').set('Cookie', cookie);
    expect(prisma.userSession.update).toHaveBeenCalledTimes(1);

    prisma.userSession.update.mockClear();
    prisma.userSession.findUnique.mockResolvedValue(sessionRow({ lastActivityAt: new Date() }));
    await api('get', '/api/auth/me').set('Cookie', cookie);
    expect(prisma.userSession.update).not.toHaveBeenCalled();
  });
});

describe('POST /api/auth/logout', () => {
  it('ends the session on the server, clears the cookie and audits it', async () => {
    const cookie = await loggedInCookie();

    const res = await api('post', '/api/auth/logout').set('Cookie', cookie);

    expect(res.status).toBe(204);
    expect(prisma.userSession.updateMany).toHaveBeenCalledWith({
      where: { id: 99, revokedAt: null },
      data: { revokedAt: expect.any(Date) },
    });
    expect(cookieFrom(res)).toMatch(/^cc_session=;/);
    expect(prisma.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: 'LOGOUT', userId: 7 }),
    });
  });

  it('answers 401 without a session and changes nothing (protected route, CC-34)', async () => {
    const res = await api('post', '/api/auth/logout');
    expect(res.status).toBe(401);
    expect(prisma.userSession.updateMany).not.toHaveBeenCalled();
  });

  it('needs the CSRF header like every other POST', async () => {
    const spy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const res = await request(app).post('/api/auth/logout');
    expect(res.status).toBe(403);
    spy.mockRestore();
  });
});
