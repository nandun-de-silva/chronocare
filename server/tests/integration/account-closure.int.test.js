// Account closure through the real API and real MySQL (CC-93, UC-49, PRV-04).
const request = require('supertest');

const { prisma, createPatient, createBookingFixture, tag } = require('./helpers');

const app = require('../../src/app');
const { hashPassword } = require('../../src/lib/password');

afterAll(() => prisma.$disconnect());

const PASSWORD = 'correct horse battery staple';
const post = (agent, path, body = {}) =>
  agent.post(`/api${path}`).set('X-ChronoCare-Request', '1').send(body);

async function loginAs(user) {
  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: await hashPassword(PASSWORD) },
  });
  const agent = request.agent(app);
  const res = await post(agent, '/auth/login', { email: user.email, password: PASSWORD });
  expect(res.status).toBe(200);
  return agent;
}

async function admin() {
  const role = await prisma.role.findUniqueOrThrow({ where: { code: 'ADMIN' } });
  const t = tag();
  const user = await prisma.user.create({
    data: {
      roleId: role.id,
      fullName: `Admin ${t}`,
      email: `admin.${t}@cc93.test`.toLowerCase(),
      emailVerifiedAt: new Date(),
    },
  });
  return loginAs(user);
}

test('a patient must tick the box, and asking twice records one request', async () => {
  const patient = await createPatient();
  const agent = await loginAs(patient);

  expect((await post(agent, '/users/me/close-account', {})).status).toBe(400);
  expect((await post(agent, '/users/me/close-account', { confirm: true })).status).toBe(202);
  expect((await post(agent, '/users/me/close-account', { confirm: true })).status).toBe(202);

  const status = await agent.get('/api/users/me/close-account');
  expect(status.body.requestedAt).not.toBeNull();
  expect(
    await prisma.auditLog.count({
      where: { userId: patient.id, action: 'ACCOUNT_CLOSURE_REQUESTED' },
    }),
  ).toBe(1);
});

test('closing erases personal data, keeps the appointment rows and ends sessions', async () => {
  const patient = await createPatient();
  const patientAgent = await loginAs(patient);
  await post(patientAgent, '/users/me/close-account', { confirm: true });

  const fixture = await createBookingFixture();
  const past = await prisma.appointment.create({
    data: {
      reference: `CC93-${tag()}`.slice(0, 30),
      patientId: patient.patient.id,
      timeSlotId: fixture.slot.id,
      serviceId: fixture.service.id,
      consultationTypeId: fixture.consultationType.id,
      status: 'Completed',
      serviceNameSnapshot: fixture.service.name,
      feeSnapshot: '2500.00',
      reason: 'Private reason for visit',
    },
  });

  const adminAgent = await admin();
  const listed = await adminAgent.get('/api/admin/closure-requests');
  expect(listed.body.map((r) => r.id)).toContain(patient.id);

  const res = await post(adminAgent, `/admin/users/${patient.id}/close`);
  expect(res.status).toBe(200);

  const user = await prisma.user.findUnique({
    where: { id: patient.id },
    include: { patient: true },
  });
  expect(user.fullName).toBe(`Closed account #${patient.id}`);
  expect(user.email).not.toBe(patient.email);
  expect(user.isActive).toBe(false);
  expect(user.passwordHash).toBeNull();
  expect(user.closedAt).not.toBeNull();
  expect(user.patient.nicNumber).toBeNull();
  expect(user.patient.mobileNumber).toBe('');

  const kept = await prisma.appointment.findUnique({ where: { id: past.id } });
  expect(kept).not.toBeNull();
  expect(kept.reason).toBeNull();
  expect(await prisma.userSession.count({ where: { userId: patient.id } })).toBe(0);
  expect((await patientAgent.get('/api/auth/me')).status).toBe(401);
  expect(
    await prisma.auditLog.count({
      where: { action: 'ACCOUNT_CLOSED', recordId: String(patient.id) },
    }),
  ).toBe(1);

  expect((await post(adminAgent, `/admin/users/${patient.id}/close`)).status).toBe(409);
});

test('upcoming appointments must be cancelled first', async () => {
  const patient = await createPatient();
  const agent = await loginAs(patient);
  await post(agent, '/users/me/close-account', { confirm: true });
  const fixture = await createBookingFixture();
  await prisma.appointment.create({
    data: {
      reference: `CC93U-${tag()}`.slice(0, 30),
      patientId: patient.patient.id,
      timeSlotId: fixture.slot.id,
      serviceId: fixture.service.id,
      consultationTypeId: fixture.consultationType.id,
      status: 'Confirmed',
      serviceNameSnapshot: fixture.service.name,
      feeSnapshot: '2500.00',
    },
  });

  const res = await post(await admin(), `/admin/users/${patient.id}/close`);
  expect(res.status).toBe(409);
  expect(res.body.error.code).toBe('UPCOMING_APPOINTMENTS');
  expect((await prisma.user.findUnique({ where: { id: patient.id } })).isActive).toBe(true);
});

test('only an administrator can close, and only after a request', async () => {
  const patient = await createPatient();
  const other = await createPatient();
  const patientAgent = await loginAs(patient);

  expect((await post(patientAgent, `/admin/users/${other.id}/close`)).status).toBe(403);
  expect((await post(await admin(), `/admin/users/${other.id}/close`)).body.error.code).toBe(
    'NO_REQUEST',
  );
});
