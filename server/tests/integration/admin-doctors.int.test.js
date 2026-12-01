// Doctor administration through the real API and real MySQL (CC-63; CC-6 FR-ADM-01 to 08,
// FR-ADM-18). Checks what the mocked tests in admin-doctors.test.js cannot: the unique
// SLMC number and email are enforced by MySQL, the links and setup token are really saved
// in one go, deactivation really counts the future appointments, and a new session's slots
// are really offered to patients straight away. Emails are faked (background-emails.js).
const request = require('supertest');

const { prisma, createPatient, createBookingFixture, tag } = require('./helpers');

const app = require('../../src/app');
const { hashPassword } = require('../../src/lib/password');
const { formatColomboDate, getColomboWeekday } = require('../../src/utils/colombo-time');

afterAll(() => prisma.$disconnect());

const PASSWORD = 'correct horse battery staple';
const send = (agent, method, path, body) =>
  agent[method](`/api${path}`).set('X-ChronoCare-Request', '1').send(body);

async function adminAgent() {
  const role = await prisma.role.findUniqueOrThrow({ where: { code: 'ADMIN' } });
  const t = tag();
  const user = await prisma.user.create({
    data: {
      roleId: role.id,
      fullName: `Admin ${t}`,
      email: `admin.${t}@cc63.test`,
      emailVerifiedAt: new Date(),
      passwordHash: await hashPassword(PASSWORD),
    },
  });
  const agent = request.agent(app);
  const res = await send(agent, 'post', '/auth/login', { email: user.email, password: PASSWORD });
  expect(res.status).toBe(200);
  return agent;
}

const WEEK = [0, 1, 2, 3, 4, 5, 6].map((weekday) =>
  weekday === 0
    ? { weekday, isClosed: true }
    : { weekday, isClosed: false, opensAt: '08:00', closesAt: '17:00' },
);

async function clinic(agent, t, n) {
  const res = await send(agent, 'post', '/admin/clinics', {
    name: `CC63 Clinic ${t} ${n}`,
    address: '1 Test Street',
    city: 'Matara',
    phoneNumber: '0412345678',
    email: `clinic${n}.${t}@cc63.test`,
    openingHours: WEEK,
  });
  expect(res.status).toBe(201);
  return res.body.id;
}

// A Monday at least a week ahead (Sri Lanka date).
function nextMonday() {
  let day = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  while (getColomboWeekday(day) !== 1) day = new Date(day.getTime() + 24 * 60 * 60 * 1000);
  return formatColomboDate(day);
}

test('TC-ADM-01 TC-ADM-02 TC-ADM-03 TC-ADM-04 adds a doctor with an account and links; MySQL refuses a second SLMC number or email', async () => {
  const agent = await adminAgent();
  const t = tag();
  const clinicId = await clinic(agent, t, 1);
  const service = await prisma.service.findFirstOrThrow({ where: { isActive: true } });
  const type = await prisma.consultationType.findFirstOrThrow({ where: { isActive: true } });
  const body = {
    fullName: `Dr CC63 ${t}`,
    email: `dr.${t}@cc63.test`,
    mobileNumber: '0771234567',
    slmcNumber: `CC63-${t}`.toUpperCase(),
    specialisationId: service.specialisationId,
    clinicIds: [clinicId],
    serviceIds: [service.id],
    consultationTypeIds: [type.id],
  };

  const created = await send(agent, 'post', '/admin/doctors', body);
  expect(created.status).toBe(201);

  const doctor = await prisma.doctor.findUniqueOrThrow({
    where: { slmcNumber: body.slmcNumber },
    include: {
      user: { include: { role: true } },
      clinics: true,
      services: true,
      consultationTypes: true,
    },
  });
  // FR-ADM-04: the login account is made in the same step, as a DOCTOR with no password.
  expect(doctor.user).toMatchObject({ email: body.email, passwordHash: null, isActive: true });
  expect(doctor.user.role.code).toBe('DOCTOR');
  expect(
    await prisma.accountToken.count({ where: { userId: doctor.userId, purpose: 'ACCOUNT_SETUP' } }),
  ).toBe(1);
  // FR-ADM-02 and 03: clinic, service and consultation type links are saved.
  expect(doctor.clinics.map((c) => c.clinicId)).toEqual([clinicId]);
  expect(doctor.services.map((s) => s.serviceId)).toEqual([service.id]);
  expect(doctor.consultationTypes.map((c) => c.consultationTypeId)).toEqual([type.id]);

  // FR-ADM-01: the same SLMC number or the same email again is refused, and nothing is added.
  const sameSlmc = await send(agent, 'post', '/admin/doctors', {
    ...body,
    email: `other.${t}@cc63.test`,
  });
  const sameEmail = await send(agent, 'post', '/admin/doctors', {
    ...body,
    slmcNumber: `CC63-X-${t}`.toUpperCase(),
  });
  expect(sameSlmc.status).toBe(409);
  expect(sameEmail.status).toBe(409);
  expect(
    await prisma.doctor.count({
      where: { slmcNumber: { startsWith: `CC63-` }, user: { email: { contains: t } } },
    }),
  ).toBe(1);
  expect(await prisma.user.count({ where: { email: `other.${t}@cc63.test` } })).toBe(0);
});

test('TC-ADM-05 updating a doctor replaces the clinic links in MySQL', async () => {
  const agent = await adminAgent();
  const t = tag();
  const first = await clinic(agent, t, 1);
  const second = await clinic(agent, t, 2);
  const f = await createBookingFixture();
  const doctorId = f.session.doctorId;
  await prisma.doctorClinic.create({ data: { doctorId, clinicId: first } });

  const res = await send(agent, 'put', `/admin/doctors/${doctorId}/clinics`, {
    clinicIds: [second],
  });

  expect(res.status).toBe(200);
  const links = await prisma.doctorClinic.findMany({
    where: { doctorId, clinicId: { in: [first, second] } },
  });
  expect(links.map((l) => l.clinicId)).toEqual([second]);
});

test('TC-ADM-07 TC-ADM-08 deactivation waits until future appointments are handled, then deactivates and reactivates the doctor and account', async () => {
  const agent = await adminAgent();
  const f = await createBookingFixture();
  const doctorId = f.session.doctorId;
  const patient = await createPatient();
  const appointment = await prisma.appointment.create({
    data: {
      reference: `CC63-${tag()}`,
      patientId: patient.patient.id,
      timeSlotId: f.slot.id,
      serviceId: f.service.id,
      consultationTypeId: f.consultationType.id,
      status: 'Confirmed',
      serviceNameSnapshot: f.service.name,
      feeSnapshot: '2500.00',
      confirmedAt: new Date(),
      activeAllocation: { create: { timeSlotId: f.slot.id } },
    },
  });

  // FR-ADM-08: refused while a future appointment remains, and it is listed for handling.
  const refused = await send(agent, 'post', `/admin/doctors/${doctorId}/deactivate`);
  expect(refused.status).toBe(409);
  expect(refused.body.error.code).toBe('FUTURE_APPOINTMENTS');
  const affected = await agent.get(`/api/admin/doctors/${doctorId}/affected-appointments`);
  expect(JSON.stringify(affected.body)).toContain(appointment.reference);

  // Cancel it: the slot is freed and the status history is written.
  const cancelled = await send(agent, 'post', `/admin/appointments/${appointment.id}/cancel`, {
    expectedStatus: 'Confirmed',
  });
  expect(cancelled.status).toBe(200);
  expect(await prisma.slotAllocation.count({ where: { appointmentId: appointment.id } })).toBe(0);
  expect(
    await prisma.appointmentStatusHistory.count({
      where: { appointmentId: appointment.id, newStatus: 'Cancelled' },
    }),
  ).toBe(1);

  // FR-ADM-07: now the doctor and their account are deactivated, and can be reactivated.
  const off = await send(agent, 'post', `/admin/doctors/${doctorId}/deactivate`);
  expect(off.status).toBe(200);
  const after = await prisma.doctor.findUniqueOrThrow({
    where: { id: doctorId },
    include: { user: true },
  });
  expect([after.isActive, after.user.isActive]).toEqual([false, false]);

  const on = await send(agent, 'post', `/admin/doctors/${doctorId}/reactivate`);
  expect(on.status).toBe(200);
  const back = await prisma.doctor.findUniqueOrThrow({
    where: { id: doctorId },
    include: { user: true },
  });
  expect([back.isActive, back.user.isActive]).toEqual([true, true]);
});

test('TC-ADM-18 a new session’s free times are offered to patients straight away', async () => {
  const agent = await adminAgent();
  const t = tag();
  const clinicId = await clinic(agent, t, 1);
  const f = await createBookingFixture();
  const doctorId = f.session.doctorId;
  await prisma.doctorClinic.create({ data: { doctorId, clinicId } });
  const DAY = nextMonday();

  const before = await request(app).get(
    `/api/doctors/${doctorId}/availability?from=${DAY}&to=${DAY}&clinicId=${clinicId}`,
  );
  expect(before.status).toBe(200);
  expect(before.body.data).toHaveLength(0);

  const created = await send(agent, 'post', '/admin/sessions', {
    doctorId,
    clinicId,
    date: DAY,
    startTime: '09:00',
    endTime: '10:00',
    slotLength: 15,
  });
  expect(created.status).toBe(201);

  const after = await request(app).get(
    `/api/doctors/${doctorId}/availability?from=${DAY}&to=${DAY}&clinicId=${clinicId}`,
  );
  expect(after.status).toBe(200);
  expect(after.body.data).toHaveLength(4);
});
