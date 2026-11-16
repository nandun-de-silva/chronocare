// Tests for the forgotten-password flow (CC-39, CC-30 4.6). The database and the mail
// server are fakes; the real-MySQL version of "one link, two clicks" belongs in
// tests/integration once CC-88 is merged.
const request = require('supertest');

jest.mock('../src/lib/prisma', () => {
  const tx = {
    accountToken: { findUnique: jest.fn(), updateMany: jest.fn(), create: jest.fn() },
    user: { update: jest.fn() },
    userSession: { updateMany: jest.fn() },
    auditLog: { create: jest.fn() },
  };
  return {
    user: { findUnique: jest.fn() },
    accountToken: { findUnique: jest.fn(), count: jest.fn() },
    notification: { create: jest.fn() },
    auditLog: { create: jest.fn() },
    $transaction: jest.fn((work) => work(tx)),
    tx,
  };
});
jest.mock('../src/lib/mailer', () => ({ sendMail: jest.fn() }));
jest.mock('../src/lib/password', () => ({
  hashPassword: jest.fn(async () => 'new-bcrypt-hash'),
  verifyPassword: jest.fn(),
}));

const app = require('../src/app');
const prisma = require('../src/lib/prisma');
const { sendMail } = require('../src/lib/mailer');
const { hashToken } = require('../src/lib/session');
const accountEmail = require('../src/services/account-email.service');
const passwordReset = require('../src/services/password-reset.service');

const TOKEN = 'Abc123_valid-looking-token-of-43-characters';
const NEW_PASSWORD = 'green tea at four on sunday';
const OWNER = { id: 21, email: 'amaya@example.com', fullName: 'Amaya Perera', isActive: true };

const post = (path, body) =>
  request(app).post(`/api/auth/${path}`).set('X-ChronoCare-Request', '1').send(body);

// Lets the work queued with sendLater (setImmediate) finish.
const afterAnswer = () => new Promise((resolve) => setImmediate(resolve));

function validLink(overrides = {}) {
  return {
    purpose: 'PASSWORD_RESET',
    usedAt: null,
    expiresAt: new Date(Date.now() + 10 * 60 * 1000),
    user: OWNER,
    ...overrides,
  };
}

beforeEach(() => {
  jest.clearAllMocks();
  sendMail.mockResolvedValue();
  prisma.user.findUnique.mockResolvedValue(OWNER);
  prisma.accountToken.count.mockResolvedValue(0);
  prisma.accountToken.findUnique.mockResolvedValue(validLink());
  // useToken inside the transaction
  prisma.tx.accountToken.findUnique.mockResolvedValue({
    id: 5,
    userId: 21,
    purpose: 'PASSWORD_RESET',
  });
  prisma.tx.accountToken.updateMany.mockResolvedValue({ count: 1 });
});

describe('POST /api/auth/forgot-password', () => {
  it('gives the same 202 answer for a known and an unknown email (SEC-PW-04)', async () => {
    const known = await post('forgot-password', { email: 'amaya@example.com' });
    prisma.user.findUnique.mockResolvedValue(null);
    const unknown = await post('forgot-password', { email: 'nobody@example.com' });

    expect(known.status).toBe(202);
    expect(unknown.status).toBe(202);
    expect(unknown.body).toEqual(known.body);
    expect(known.body).toEqual(passwordReset.FORGOT_ANSWER);
  });

  it('sends a link (token after "#") only for an active account, after the answer', async () => {
    // The service answers before it even looks the email up (same timing for every email).
    passwordReset.requestPasswordReset('amaya@example.com');
    expect(prisma.user.findUnique).not.toHaveBeenCalled();
    await afterAnswer();
    await afterAnswer();
    jest.clearAllMocks();
    sendMail.mockResolvedValue();

    const res = await post('forgot-password', { email: ' Amaya@Example.com ' });
    expect(res.status).toBe(202);
    await afterAnswer();
    await afterAnswer();
    expect(prisma.user.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({ where: { email: 'amaya@example.com' } }),
    );
    expect(sendMail).toHaveBeenCalledTimes(1);
    const { to, text } = sendMail.mock.calls[0][0];
    expect(to).toBe('amaya@example.com');
    expect(text).toMatch(/\/reset-password#token=[A-Za-z0-9_-]{43}\n/);
  });

  it('makes a 30-minute PASSWORD_RESET token and cancels older reset links', async () => {
    expect(await passwordReset.sendResetLink('amaya@example.com')).toBe(true);

    const cancel = prisma.tx.accountToken.updateMany.mock.calls[0][0];
    expect(cancel.where).toEqual(
      expect.objectContaining({ userId: 21, purpose: 'PASSWORD_RESET', usedAt: null }),
    );
    const { data } = prisma.tx.accountToken.create.mock.calls[0][0];
    expect(data.purpose).toBe('PASSWORD_RESET');
    const minutes = (data.expiresAt.getTime() - Date.now()) / 60000;
    expect(minutes).toBeGreaterThan(29);
    expect(minutes).toBeLessThanOrEqual(30);
  });

  it('sends nothing for an unknown or deactivated account', async () => {
    prisma.user.findUnique.mockResolvedValueOnce(null);
    expect(await passwordReset.sendResetLink('nobody@example.com')).toBe(false);
    prisma.user.findUnique.mockResolvedValueOnce({ ...OWNER, isActive: false });
    expect(await passwordReset.sendResetLink('amaya@example.com')).toBe(false);
    expect(sendMail).not.toHaveBeenCalled();
  });

  it('sends at most 3 links per hour to one email (CC-30 section 7)', async () => {
    prisma.accountToken.count.mockResolvedValue(passwordReset.PER_EMAIL_LIMIT);
    expect(await passwordReset.sendResetLink('amaya@example.com')).toBe(false);
    expect(sendMail).not.toHaveBeenCalled();
    expect(prisma.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: 'PASSWORD_RESET_LIMITED', userId: 21 }),
    });
  });

  it('refuses a body that is not one email address', async () => {
    expect((await post('forgot-password', { email: 'not-an-email' })).status).toBe(400);
    expect((await post('forgot-password', { email: 'a@b.com', role: 'ADMIN' })).status).toBe(400);
  });
});

describe('POST /api/auth/reset-password', () => {
  it('changes the password, clears the lock-out and ends every session in one transaction', async () => {
    const res = await post('reset-password', { token: TOKEN, password: NEW_PASSWORD });

    expect(res.status).toBe(200);
    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(prisma.tx.user.update).toHaveBeenCalledWith({
      where: { id: 21 },
      data: { passwordHash: 'new-bcrypt-hash', failedLoginCount: 0, lockedUntil: null },
    });
    expect(prisma.tx.userSession.updateMany).toHaveBeenCalledWith({
      where: { userId: 21, revokedAt: null },
      data: { revokedAt: expect.any(Date) },
    });
    expect(prisma.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: 'PASSWORD_RESET', userId: 21 }),
    });
    // The token is looked up by its hash only; the plain token never reaches the database.
    expect(prisma.accountToken.findUnique.mock.calls[0][0].where).toEqual({
      tokenHash: hashToken(TOKEN),
    });
  });

  it('sends the "password changed" email after the answer', async () => {
    await post('reset-password', { token: TOKEN, password: NEW_PASSWORD });
    await afterAnswer();
    expect(sendMail).toHaveBeenCalledWith(
      expect.objectContaining({ to: 'amaya@example.com', subject: accountEmail.CHANGED_TITLE }),
    );
  });

  it.each([
    ['unknown', null],
    ['used', validLink({ usedAt: new Date() })],
    ['expired', validLink({ expiresAt: new Date(Date.now() - 1000) })],
    ['a verification link', validLink({ purpose: 'EMAIL_VERIFICATION' })],
    ['for a deactivated account', validLink({ user: { ...OWNER, isActive: false } })],
  ])('refuses a link that is %s with 400 LINK_INVALID and changes nothing', async (_, row) => {
    prisma.accountToken.findUnique.mockResolvedValue(row);
    const res = await post('reset-password', { token: TOKEN, password: NEW_PASSWORD });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('LINK_INVALID');
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('two clicks on one link at the same moment: only one changes the password', async () => {
    // The database lets only the first "use this token" update change a row; the second
    // finds usedAt already set and changes 0 rows. (Updates without an id are the
    // "cancel other links" step.)
    let used = false;
    prisma.tx.accountToken.updateMany.mockImplementation(async ({ where }) => {
      if (where.id === undefined) return { count: 0 };
      if (used) return { count: 0 };
      used = true;
      return { count: 1 };
    });

    const [a, b] = await Promise.all([
      post('reset-password', { token: TOKEN, password: NEW_PASSWORD }),
      post('reset-password', { token: TOKEN, password: NEW_PASSWORD }),
    ]);

    expect([a.status, b.status].sort()).toEqual([200, 400]);
    expect(prisma.tx.user.update).toHaveBeenCalledTimes(1);
  });

  it('checks the password rules first and keeps the link usable when they fail', async () => {
    const tooCommon = await post('reset-password', {
      token: TOKEN,
      password: 'passwordpassword',
    });
    const withName = await post('reset-password', {
      token: TOKEN,
      password: 'amaya likes green tea a lot',
    });
    const tooShort = await post('reset-password', { token: TOKEN, password: 'short one' });

    for (const res of [tooCommon, withName, tooShort]) {
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    }
    expect(prisma.$transaction).not.toHaveBeenCalled(); // link not used
  });

  it('needs the CSRF header like every other POST', async () => {
    const res = await request(app)
      .post('/api/auth/reset-password')
      .send({ token: TOKEN, password: NEW_PASSWORD });
    expect(res.status).toBe(403);
  });
});
