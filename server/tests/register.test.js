// API tests for POST /api/auth/register (CC-32). The database is a fake, so no MySQL is needed.
const request = require('supertest');

// Fake Prisma. "tx" is the object the service receives inside $transaction.
jest.mock('../src/lib/prisma', () => {
  const tx = {
    role: { findUnique: jest.fn() },
    user: { create: jest.fn() },
    auditLog: { create: jest.fn() },
    accountToken: { updateMany: jest.fn(), create: jest.fn() },
  };
  return {
    user: { findUnique: jest.fn() },
    patient: { findUnique: jest.fn() },
    privacyNotice: { findFirst: jest.fn() },
    auditLog: { create: jest.fn() },
    $transaction: jest.fn((work) => work(tx)),
    tx,
  };
});

// Emails are checked by what the service asks to send; nothing reaches a mail server.
// sendLater runs the task at once here, so the tests can see it.
jest.mock('../src/services/account-email.service', () => ({
  sendLater: jest.fn((task) => task()),
  sendVerificationEmail: jest.fn().mockResolvedValue(true),
  sendAlreadyRegisteredEmail: jest.fn().mockResolvedValue(),
  sendIdentityInUseEmail: jest.fn().mockResolvedValue(),
}));

const crypto = require('crypto');
const app = require('../src/app');
const prisma = require('../src/lib/prisma');
const accountEmail = require('../src/services/account-email.service');

const SAME_RESPONSE = {
  message:
    'Thank you. If these details can be used, your account has been created and we have ' +
    'sent a link to your email address. Open it to verify your email before you book.',
};

const form = {
  fullName: 'Kasun Silva',
  email: 'Kasun.Silva@Example.com',
  mobileNumber: '077 123 4567',
  nicNumber: '199012345678',
  password: 'blue tea at four o clock',
  privacyNoticeVersion: 'TEST-1.0',
  privacyConsent: true,
};

// The React app always sends the CSRF header (client/src/api/client.js), so the tests do too.
const register = (body) =>
  request(app).post('/api/auth/register').set('X-ChronoCare-Request', '1').send(body);

beforeEach(() => {
  jest.clearAllMocks();
  // Default: nothing is taken yet, and the seed data exists.
  prisma.user.findUnique.mockResolvedValue(null);
  prisma.patient.findUnique.mockResolvedValue(null);
  prisma.tx.role.findUnique.mockResolvedValue({ id: 4, code: 'PATIENT' });
  prisma.privacyNotice.findFirst.mockResolvedValue({
    id: 1,
    version: 'TEST-1.0',
    content: 'Fictional notice for tests.',
    effectiveAt: new Date('2026-01-01'),
  });
  prisma.tx.user.create.mockResolvedValue({ id: 10 });
});

describe('POST /api/auth/register', () => {
  it('creates a verification token in the same transaction and stores only its hash (CC-38)', async () => {
    await register(form);

    const { data } = prisma.tx.accountToken.create.mock.calls[0][0];
    expect(data.userId).toBe(10);
    expect(data.purpose).toBe('EMAIL_VERIFICATION');
    expect(data.tokenHash).toMatch(/^[0-9a-f]{64}$/); // SHA-256 in hex
    const hours = (data.expiresAt - Date.now()) / 3600000;
    expect(hours).toBeGreaterThan(23.9);
    expect(hours).toBeLessThanOrEqual(24);
  });

  it('emails the verification link after the commit, with the token that matches the hash', async () => {
    await register(form);

    expect(accountEmail.sendVerificationEmail).toHaveBeenCalledTimes(1);
    const sent = accountEmail.sendVerificationEmail.mock.calls[0][0];
    expect(sent).toEqual(
      expect.objectContaining({
        userId: 10,
        email: 'kasun.silva@example.com',
        fullName: 'Kasun Silva',
      }),
    );
    const { tokenHash } = prisma.tx.accountToken.create.mock.calls[0][0].data;
    expect(crypto.createHash('sha256').update(sent.token).digest('hex')).toBe(tokenHash);
  });

  it('creates a patient with a hashed password, consent and an audit entry', async () => {
    const res = await register(form);

    expect(res.status).toBe(202);
    expect(res.body).toEqual(SAME_RESPONSE);

    const { data } = prisma.tx.user.create.mock.calls[0][0];
    expect(data.roleId).toBe(4);
    expect(data.email).toBe('kasun.silva@example.com');
    expect(data.passwordHash).toMatch(/^\$2/);
    expect(data.passwordHash).not.toContain(form.password);
    expect(data.patient.create.mobileNumber).toBe('0771234567');
    expect(data.privacyConsents.create.privacyNoticeId).toBe(1);

    expect(prisma.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: 'ACCOUNT_CREATED', userId: 10 }),
    });
  });

  it('gives the same answer for a duplicate email and creates nothing', async () => {
    prisma.user.findUnique.mockResolvedValue({ id: 3 });

    const res = await register(form);

    expect(res.status).toBe(202);
    expect(res.body).toEqual(SAME_RESPONSE);
    expect(prisma.$transaction).not.toHaveBeenCalled();
    // The owner of that account is told; no verification link is sent.
    expect(accountEmail.sendAlreadyRegisteredEmail).toHaveBeenCalledWith({
      userId: 3,
      email: 'kasun.silva@example.com',
    });
    expect(accountEmail.sendVerificationEmail).not.toHaveBeenCalled();
  });

  it('gives the same answer for a duplicate NIC, creates nothing and audits it', async () => {
    prisma.patient.findUnique.mockResolvedValue({ id: 7 });

    const res = await register(form);

    expect(res.status).toBe(202);
    expect(res.body).toEqual(SAME_RESPONSE);
    expect(prisma.$transaction).not.toHaveBeenCalled();
    expect(prisma.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: 'REGISTRATION_DUPLICATE_ID', recordId: '7' }),
    });
    // The entered address is asked to contact the clinic; the other patient is not told.
    expect(accountEmail.sendIdentityInUseEmail).toHaveBeenCalledWith({
      email: 'kasun.silva@example.com',
    });
    expect(accountEmail.sendVerificationEmail).not.toHaveBeenCalled();
  });

  it('gives the same answer for a duplicate passport and audits it', async () => {
    // Only the passport lookup finds a patient, so this proves the passport check on its own.
    prisma.patient.findUnique.mockImplementation(({ where }) =>
      Promise.resolve(where.passportNumber ? { id: 8 } : null),
    );

    const res = await register({ ...form, passportNumber: 'N1234567' });

    expect(res.status).toBe(202);
    expect(res.body).toEqual(SAME_RESPONSE);
    expect(prisma.$transaction).not.toHaveBeenCalled();
    expect(prisma.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: 'REGISTRATION_DUPLICATE_ID', recordId: '8' }),
    });
  });

  it('refuses consent to an old notice version and creates nothing (PRV-01)', async () => {
    const res = await register({ ...form, privacyNoticeVersion: 'TEST-0.9' });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('NOTICE_CHANGED');
    expect(prisma.user.findUnique).not.toHaveBeenCalled(); // answer does not depend on the email
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('refuses a registration that does not say which notice was read', async () => {
    const { status } = await register({ ...form, privacyNoticeVersion: undefined });
    expect(status).toBe(400);
  });

  it('gives the same answer when two registrations arrive at the same moment', async () => {
    prisma.tx.user.create.mockRejectedValue(Object.assign(new Error('unique'), { code: 'P2002' }));

    const res = await register(form);

    expect(res.status).toBe(202);
    expect(res.body).toEqual(SAME_RESPONSE);
    expect(accountEmail.sendVerificationEmail).not.toHaveBeenCalled(); // nothing was saved
  });

  it('rejects a password that contains the name, with a field error', async () => {
    const res = await register({ ...form, password: 'silva family holiday 2026' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.fields.password[0]).toMatch(/name/);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('shows an error for each wrong field', async () => {
    const res = await register({ ...form, email: 'not-an-email', privacyConsent: false });

    expect(res.status).toBe(400);
    expect(res.body.error.fields.email).toBeDefined();
    expect(res.body.error.fields.privacyConsent).toBeDefined();
  });

  it('refuses a request that tries to choose its own role', async () => {
    const res = await register({ ...form, role: 'ADMIN' });

    expect(res.status).toBe(400);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });
});
