// Tests for email verification (CC-38): one-time tokens, POST /api/auth/verify-email,
// resending a link and the account emails. The database and the mail server are fakes.
const crypto = require('crypto');
const request = require('supertest');

jest.mock('../src/lib/prisma', () => {
  const tx = {
    accountToken: { findUnique: jest.fn(), updateMany: jest.fn(), create: jest.fn() },
    user: { updateMany: jest.fn() },
    auditLog: { create: jest.fn() },
  };
  return {
    notification: { create: jest.fn() },
    auditLog: { create: jest.fn() },
    $transaction: jest.fn((work) => work(tx)),
    tx,
  };
});
jest.mock('../src/lib/mailer', () => ({ sendMail: jest.fn() }));

const app = require('../src/app');
const prisma = require('../src/lib/prisma');
const { sendMail } = require('../src/lib/mailer');
const { issueToken, useToken } = require('../src/lib/account-token');
const accountEmail = require('../src/services/account-email.service');
const { resendVerification } = require('../src/services/email-verification.service');

const sha256 = (t) => crypto.createHash('sha256').update(t).digest('hex');
const TOKEN = 'Abc123_valid-looking-token-of-43-characters';
const verify = (body) =>
  request(app).post('/api/auth/verify-email').set('X-ChronoCare-Request', '1').send(body);

beforeEach(() => {
  jest.clearAllMocks();
  prisma.tx.accountToken.findUnique.mockResolvedValue({
    id: 5,
    userId: 21,
    purpose: 'EMAIL_VERIFICATION',
  });
  prisma.tx.accountToken.updateMany.mockResolvedValue({ count: 1 });
  sendMail.mockResolvedValue();
});

describe('one-time tokens (lib/account-token.js)', () => {
  it('stores only the SHA-256 hash and returns the plain token for the link', async () => {
    const token = await issueToken(prisma.tx, { userId: 21, purpose: 'EMAIL_VERIFICATION' });
    const { data } = prisma.tx.accountToken.create.mock.calls[0][0];
    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/); // 32 random bytes in base64url
    expect(data.tokenHash).toBe(sha256(token));
    expect(JSON.stringify(data)).not.toContain(token);
  });

  it('cancels older unused links of the same purpose before making a new one', async () => {
    await issueToken(prisma.tx, { userId: 21, purpose: 'EMAIL_VERIFICATION' });
    const cancel = prisma.tx.accountToken.updateMany.mock.calls[0][0];
    expect(cancel.where).toEqual(
      expect.objectContaining({ userId: 21, purpose: 'EMAIL_VERIFICATION', usedAt: null }),
    );
    expect(cancel.data.usedAt).toBeInstanceOf(Date);
  });

  it('uses a token with one conditional update and returns the user', async () => {
    const userId = await useToken(prisma.tx, { token: TOKEN, purpose: 'EMAIL_VERIFICATION' });
    expect(userId).toBe(21);
    const { where } = prisma.tx.accountToken.updateMany.mock.calls[0][0];
    expect(where).toEqual(expect.objectContaining({ id: 5, usedAt: null }));
    expect(where.expiresAt.gt).toBeInstanceOf(Date);
  });

  it('returns null for a used or expired token (the update changes 0 rows)', async () => {
    prisma.tx.accountToken.updateMany.mockResolvedValue({ count: 0 });
    expect(await useToken(prisma.tx, { token: TOKEN, purpose: 'EMAIL_VERIFICATION' })).toBeNull();
  });

  it('returns null for an unknown token, a wrong purpose or a token of the wrong size', async () => {
    prisma.tx.accountToken.findUnique.mockResolvedValueOnce(null);
    expect(await useToken(prisma.tx, { token: TOKEN, purpose: 'EMAIL_VERIFICATION' })).toBeNull();
    expect(await useToken(prisma.tx, { token: TOKEN, purpose: 'PASSWORD_RESET' })).toBeNull();
    expect(await useToken(prisma.tx, { token: 'short', purpose: 'EMAIL_VERIFICATION' })).toBeNull();
  });
});

describe('POST /api/auth/verify-email', () => {
  it('verifies the email, uses the token and writes the audit row in one transaction', async () => {
    const res = await verify({ token: TOKEN });

    expect(res.status).toBe(200);
    expect(res.body.message).toMatch(/verified/);
    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(prisma.tx.user.updateMany).toHaveBeenCalledWith({
      where: { id: 21, emailVerifiedAt: null },
      data: { emailVerifiedAt: expect.any(Date) },
    });
    expect(prisma.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: 'EMAIL_VERIFIED', userId: 21 }),
    });
  });

  it('gives the same 400 LINK_INVALID for a used, expired or unknown link and changes nothing', async () => {
    prisma.tx.accountToken.updateMany.mockResolvedValue({ count: 0 });

    const res = await verify({ token: TOKEN });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('LINK_INVALID');
    expect(prisma.tx.user.updateMany).not.toHaveBeenCalled();
    expect(prisma.tx.auditLog.create).not.toHaveBeenCalled();
  });

  it('refuses a request without a token, or with extra fields', async () => {
    expect((await verify({})).status).toBe(400);
    expect((await verify({ token: TOKEN, userId: 1 })).status).toBe(400);
  });

  it('needs the CSRF header like every other POST', async () => {
    const res = await request(app).post('/api/auth/verify-email').send({ token: TOKEN });
    expect(res.status).toBe(403);
  });
});

describe('resending the verification link', () => {
  const patient = { userId: 21, email: 'ruwan.cc38@example.com', fullName: 'Ruwan Fernando' };

  it('makes a new token (old link cancelled) and sends it after the answer', async () => {
    const spy = jest.spyOn(accountEmail, 'sendLater').mockImplementation(() => {});

    const result = await resendVerification({ ...patient, emailVerified: false });

    expect(result.status).toBe(202);
    expect(prisma.tx.accountToken.create).toHaveBeenCalledTimes(1);
    expect(spy).toHaveBeenCalledTimes(1);
    expect(prisma.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: 'VERIFICATION_RESENT', userId: 21 }),
    });
    spy.mockRestore();
  });

  it('does nothing for an email that is already verified', async () => {
    const result = await resendVerification({ ...patient, emailVerified: true });

    expect(result.status).toBe(200);
    expect(prisma.tx.accountToken.create).not.toHaveBeenCalled();
  });
});

describe('account emails (services/account-email.service.js)', () => {
  it('puts the token after "#" in the link, on its own line', async () => {
    await accountEmail.sendVerificationEmail({
      userId: 21,
      email: 'amal.cc38@example.com',
      fullName: 'Amal Perera',
      token: TOKEN,
    });

    const { to, text } = sendMail.mock.calls[0][0];
    expect(to).toBe('amal.cc38@example.com');
    expect(text).toContain(`\nhttp://localhost:5173/verify-email#token=${TOKEN}\n`);
    expect(text).not.toContain('?token=');
  });

  it('records the email as SENT, without the link', async () => {
    await accountEmail.sendVerificationEmail({
      userId: 21,
      email: 'a@example.com',
      fullName: 'A',
      token: TOKEN,
    });

    const { data } = prisma.notification.create.mock.calls[0][0];
    expect(data).toEqual(expect.objectContaining({ userId: 21, channel: 'EMAIL', status: 'SENT' }));
    expect(JSON.stringify(data)).not.toContain(TOKEN);
  });

  it('never throws when the mail server is down: records FAILED and keeps going (FR-NOT-10)', async () => {
    sendMail.mockRejectedValue(Object.assign(new Error(''), { code: 'ECONNREFUSED' }));
    const log = jest.spyOn(console, 'error').mockImplementation(() => {});

    const ok = await accountEmail.sendVerificationEmail({
      userId: 21,
      email: 'a@example.com',
      fullName: 'A',
      token: TOKEN,
    });

    expect(ok).toBe(false);
    expect(prisma.notification.create.mock.calls[0][0].data.status).toBe('FAILED');
    expect(log.mock.calls[0][0]).toContain('ECONNREFUSED');
    expect(log.mock.calls[0][0]).not.toContain(TOKEN); // never log the link (SEC-LOG-03)
    log.mockRestore();
  });

  it('puts the login link on its own line in the "already registered" email', async () => {
    await accountEmail.sendAlreadyRegisteredEmail({ userId: 3, email: 'nimal.test@example.com' });
    expect(sendMail.mock.calls[0][0].text).toContain('\nhttp://localhost:5173/login\n');
  });
});
