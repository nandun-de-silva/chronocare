// Change password through the real API and real MySQL (CC-95, CC-9 SEC-ID-04).
const request = require('supertest');

const { prisma, createPatient } = require('./helpers');

const app = require('../../src/app');
const { hashPassword, verifyPassword } = require('../../src/lib/password');

afterAll(() => prisma.$disconnect());

const OLD = 'correct horse battery staple';
const NEW = 'green tea at four on a quiet sunday';

const post = (agent, path, body = {}) =>
  agent.post(`/api${path}`).set('X-ChronoCare-Request', '1').send(body);

async function loggedInPatient() {
  const patient = await createPatient();
  await prisma.user.update({
    where: { id: patient.id },
    data: { passwordHash: await hashPassword(OLD) },
  });
  const login = async () => {
    const agent = request.agent(app);
    const res = await post(agent, '/auth/login', { email: patient.email, password: OLD });
    expect(res.status).toBe(200);
    return agent;
  };
  return { patient, login };
}

const change = (agent, currentPassword, newPassword) =>
  post(agent, '/auth/change-password', { currentPassword, newPassword });

test('changes the password, keeps this session and ends the others', async () => {
  const { patient, login } = await loggedInPatient();
  const here = await login();
  const other = await login();

  const res = await change(here, OLD, NEW);

  expect(res.status).toBe(200);
  expect((await here.get('/api/auth/me')).status).toBe(200);
  expect((await other.get('/api/auth/me')).status).toBe(401);
  const user = await prisma.user.findUnique({ where: { id: patient.id } });
  expect(await verifyPassword(NEW, user.passwordHash)).toBe(true);
  expect(
    await prisma.auditLog.count({ where: { userId: patient.id, action: 'PASSWORD_CHANGED' } }),
  ).toBe(1);

  const oldLogin = await post(request.agent(app), '/auth/login', {
    email: patient.email,
    password: OLD,
  });
  expect(oldLogin.status).toBe(401);
});

test('5 wrong current passwords lock the account and change nothing', async () => {
  const { patient, login } = await loggedInPatient();
  const agent = await login();

  for (let i = 0; i < 5; i += 1) {
    const res = await change(agent, 'not the right password', NEW);
    expect(res.status).toBe(400);
    expect(res.body.error.fields.currentPassword).toBeDefined();
  }

  const user = await prisma.user.findUnique({ where: { id: patient.id } });
  expect(user.lockedUntil.getTime()).toBeGreaterThan(Date.now());
  expect(await verifyPassword(OLD, user.passwordHash)).toBe(true);
  expect((await change(agent, OLD, NEW)).status).toBe(400);
});

test('refuses a weak or unchanged new password', async () => {
  const { login } = await loggedInPatient();
  const agent = await login();

  expect((await change(agent, OLD, 'too short')).status).toBe(400);
  const same = await change(agent, OLD, OLD);
  expect(same.status).toBe(400);
  expect(same.body.error.fields.newPassword).toBeDefined();
});

test('cancels an earlier reset link', async () => {
  const { patient, login } = await loggedInPatient();
  const agent = await login();
  const token = await prisma.accountToken.create({
    data: {
      userId: patient.id,
      purpose: 'PASSWORD_RESET',
      tokenHash: `cc95-${patient.id}`,
      expiresAt: new Date(Date.now() + 600000),
    },
  });

  await change(agent, OLD, NEW);

  expect((await prisma.accountToken.findUnique({ where: { id: token.id } })).usedAt).not.toBeNull();
});

test('needs a login', async () => {
  expect((await change(request(app), OLD, NEW)).status).toBe(401);
});
