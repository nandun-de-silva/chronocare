// Administrator two-step sign-in through the real API and real MySQL (CC-91, CC-30 4.8).
// Codes are worked out from a known secret and the current time, so no phone is needed.
const crypto = require('crypto');

const request = require('supertest');

const { prisma, createPatient, tag } = require('./helpers');

const app = require('../../src/app');
const { encryptSecret } = require('../../src/lib/mfa-crypto');
const { hashPassword } = require('../../src/lib/password');
const { codeForStep, stepAt } = require('../../src/lib/totp');
const { hashRecoveryCode } = require('../../src/services/mfa.service');

afterAll(() => prisma.$disconnect());

const SECRET = 'JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP';
const PASSWORD = 'correct horse battery staple';

const post = (agent, path, body = {}) =>
  agent.post(`/api${path}`).set('X-ChronoCare-Request', '1').send(body);

async function createAdmin({ enabled = true } = {}) {
  const t = tag();
  const role = await prisma.role.findUniqueOrThrow({ where: { code: 'ADMIN' } });
  const user = await prisma.user.create({
    data: {
      roleId: role.id,
      fullName: `Admin ${t}`,
      email: `admin.${t}@cc91.test`.toLowerCase(),
      emailVerifiedAt: new Date(),
      passwordHash: await hashPassword(PASSWORD),
    },
  });
  if (!enabled) return user;
  return prisma.user.update({
    where: { id: user.id },
    data: { mfaSecretEncrypted: encryptSecret(SECRET, user.id), mfaEnabledAt: new Date() },
  });
}

async function passwordStep(user) {
  const agent = request.agent(app);
  const res = await post(agent, '/auth/login', { email: user.email, password: PASSWORD });
  expect(res.status).toBe(200);
  expect(res.body).toEqual({ mfaRequired: true });
  return { agent, res };
}

const audits = (userId, action) => prisma.auditLog.count({ where: { userId, action } });

test('a correct password alone creates no session', async () => {
  const admin = await createAdmin();
  const { agent, res } = await passwordStep(admin);

  const cookies = res.headers['set-cookie'].join(';');
  expect(cookies).toContain('cc_mfa=');
  expect(cookies).not.toContain('cc_session=');
  expect(await prisma.userSession.count({ where: { userId: admin.id } })).toBe(0);
  expect((await agent.get('/api/auth/me')).status).toBe(401);
  expect(await audits(admin.id, 'MFA_CHALLENGE_CREATED')).toBe(1);
});

test('the right code logs in, and the same code cannot be used again', async () => {
  const admin = await createAdmin();
  const code = codeForStep(SECRET, stepAt());
  const first = await passwordStep(admin);

  const ok = await post(first.agent, '/auth/mfa/verify', { code });
  expect(ok.status).toBe(200);
  expect(ok.body).toEqual({ role: 'ADMIN' });
  expect((await first.agent.get('/api/auth/me')).status).toBe(200);
  expect(await audits(admin.id, 'MFA_SUCCESS')).toBe(1);
  expect(await audits(admin.id, 'LOGIN_SUCCESS')).toBe(1);

  const second = await passwordStep(admin);
  const replay = await post(second.agent, '/auth/mfa/verify', { code });
  expect(replay.status).toBe(401);
  expect(replay.body.error.code).toBe('MFA_INVALID');
  expect(await prisma.userSession.count({ where: { userId: admin.id } })).toBe(1);
});

test('an expired challenge is refused', async () => {
  const admin = await createAdmin();
  const { agent } = await passwordStep(admin);
  await prisma.accountToken.updateMany({
    where: { userId: admin.id, purpose: 'MFA_CHALLENGE' },
    data: { expiresAt: new Date(Date.now() - 1000) },
  });

  const res = await post(agent, '/auth/mfa/verify', { code: codeForStep(SECRET, stepAt()) });
  expect(res.status).toBe(401);
  expect(res.body.error.code).toBe('MFA_CHALLENGE_INVALID');
});

test('5 wrong codes lock the account, and a new password step does not reset the count', async () => {
  const admin = await createAdmin();
  const current = stepAt();
  const valid = new Set([-1, 0, 1].map((d) => codeForStep(SECRET, current + d)));
  const wrong = ['000000', '111111', '222222', '333333'].find((c) => !valid.has(c));

  let session = await passwordStep(admin);
  for (let i = 0; i < 2; i += 1) {
    expect((await post(session.agent, '/auth/mfa/verify', { code: wrong })).status).toBe(401);
  }
  session = await passwordStep(admin);
  expect((await prisma.user.findUnique({ where: { id: admin.id } })).mfaFailedCount).toBe(2);
  for (let i = 0; i < 3; i += 1) {
    expect((await post(session.agent, '/auth/mfa/verify', { code: wrong })).status).toBe(401);
  }

  const locked = await prisma.user.findUnique({ where: { id: admin.id } });
  expect(locked.mfaFailedCount).toBe(5);
  expect(locked.lockedUntil.getTime()).toBeGreaterThan(Date.now());
  const after = await post(session.agent, '/auth/mfa/verify', {
    code: codeForStep(SECRET, current),
  });
  expect(after.body.error.code).toBe('MFA_CHALLENGE_INVALID');
  const login = await post(request.agent(app), '/auth/login', {
    email: admin.email,
    password: PASSWORD,
  });
  expect(login.status).toBe(401);
});

test('the count starts again after a lock has ended', async () => {
  const admin = await createAdmin();
  await prisma.user.update({
    where: { id: admin.id },
    data: { mfaFailedCount: 5, lockedUntil: new Date(Date.now() - 1000) },
  });
  const { agent } = await passwordStep(admin);
  await post(agent, '/auth/mfa/verify', { code: '000000' });
  await post(agent, '/auth/mfa/verify', { code: '111111' });

  const user = await prisma.user.findUnique({ where: { id: admin.id } });
  expect(user.mfaFailedCount).toBe(2);
  expect(user.lockedUntil).toBeNull();
});

test('two requests with the same challenge and code cannot both log in', async () => {
  const admin = await createAdmin();
  const { agent } = await passwordStep(admin);
  const code = codeForStep(SECRET, stepAt());

  const results = await Promise.all([
    post(agent, '/auth/mfa/verify', { code }),
    post(agent, '/auth/mfa/verify', { code }),
  ]);

  expect(results.filter((r) => r.status === 200)).toHaveLength(1);
  expect(await prisma.userSession.count({ where: { userId: admin.id } })).toBe(1);
});

test('a recovery code works once', async () => {
  const admin = await createAdmin();
  // A new code every run: codeHash is unique, and the test database is kept between runs.
  const code = crypto.randomBytes(8).toString('hex').toUpperCase();
  await prisma.mfaRecoveryCode.create({
    data: { userId: admin.id, codeHash: hashRecoveryCode(code) },
  });

  const first = await passwordStep(admin);
  expect((await post(first.agent, '/auth/mfa/verify', { recoveryCode: code })).status).toBe(200);
  expect(await audits(admin.id, 'MFA_RECOVERY_CODE_USED')).toBe(1);

  const second = await passwordStep(admin);
  expect((await post(second.agent, '/auth/mfa/verify', { recoveryCode: code })).status).toBe(401);
});

test('set-up stores the secret encrypted and the recovery codes hashed', async () => {
  const admin = await createAdmin({ enabled: false });
  const agent = request.agent(app);
  const login = await post(agent, '/auth/login', { email: admin.email, password: PASSWORD });
  expect(login.body).toEqual({ role: 'ADMIN' });

  const started = await post(agent, '/auth/mfa/setup');
  expect(started.status).toBe(200);
  expect(started.body.qrCode).toMatch(/^data:image\/png;base64,/);

  const code = codeForStep(started.body.secret, stepAt());
  const confirmed = await post(agent, '/auth/mfa/setup/confirm', { code });
  expect(confirmed.status).toBe(200);
  expect(confirmed.body.recoveryCodes).toHaveLength(10);

  const user = await prisma.user.findUnique({ where: { id: admin.id } });
  expect(user.mfaEnabledAt).not.toBeNull();
  expect(user.mfaSecretEncrypted).not.toContain(started.body.secret);
  const stored = await prisma.mfaRecoveryCode.findMany({ where: { userId: admin.id } });
  expect(stored).toHaveLength(10);
  expect(stored.map((r) => r.codeHash)).not.toContain(confirmed.body.recoveryCodes[0]);
  expect((await post(agent, '/auth/mfa/setup')).status).toBe(409);
});

test('removing the set-up needs the password', async () => {
  const admin = await createAdmin();
  const { agent } = await passwordStep(admin);
  await post(agent, '/auth/mfa/verify', { code: codeForStep(SECRET, stepAt()) });

  expect((await post(agent, '/auth/mfa/reset', { password: 'wrong password here' })).status).toBe(
    400,
  );
  expect((await post(agent, '/auth/mfa/reset', { password: PASSWORD })).status).toBe(204);
  const user = await prisma.user.findUnique({ where: { id: admin.id } });
  expect(user.mfaEnabledAt).toBeNull();
  expect(user.mfaSecretEncrypted).toBeNull();
});

test('a patient cannot use the set-up routes', async () => {
  const patient = await createPatient();
  await prisma.user.update({
    where: { id: patient.id },
    data: { passwordHash: await hashPassword(PASSWORD) },
  });
  const agent = request.agent(app);
  const login = await post(agent, '/auth/login', { email: patient.email, password: PASSWORD });
  expect(login.body).toEqual({ role: 'PATIENT' });
  expect((await post(agent, '/auth/mfa/setup')).status).toBe(403);
});
