// Clinics and doctor schedules through the real API and real MySQL (CC-55, UC-42, UC-44).
// Checks what the mocked tests cannot: the queries, row locks and slot changes really work.
const request = require('supertest');

const { prisma, createPatient, tag } = require('./helpers');

const app = require('../../src/app');
const { hashPassword } = require('../../src/lib/password');
const {
  formatColomboDate,
  getColomboWeekday,
  parseColomboDateTime,
} = require('../../src/utils/colombo-time');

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
      email: `admin.${t}@cc55.test`,
      emailVerifiedAt: new Date(),
      passwordHash: await hashPassword(PASSWORD),
    },
  });
  const agent = request.agent(app);
  const res = await send(agent, 'post', '/auth/login', { email: user.email, password: PASSWORD });
  expect(res.status).toBe(200);
  return agent;
}

// A Monday at least a week ahead (Sri Lanka date).
function nextMonday() {
  let day = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  while (getColomboWeekday(day) !== 1) day = new Date(day.getTime() + 24 * 60 * 60 * 1000);
  return formatColomboDate(day);
}

const WEEK = [0, 1, 2, 3, 4, 5, 6].map((weekday) =>
  weekday === 0
    ? { weekday, isClosed: true }
    : { weekday, isClosed: false, opensAt: '08:00', closesAt: '17:00' },
);

test('TC-ADM-13 TC-ADM-15 TC-ADM-16 TC-ADM-17 TC-ADM-19 add a clinic, schedule a doctor, protect a booked slot, then deactivate the clinic', async () => {
  const agent = await adminAgent();
  const t = tag();
  const DAY = nextMonday();

  // UC-42: add a clinic with its weekly opening hours.
  const added = await send(agent, 'post', '/admin/clinics', {
    name: `CC55 Clinic ${t}`,
    address: '1 Test Street',
    city: 'Galle',
    phoneNumber: '0912345678',
    email: `clinic.${t}@cc55.test`,
    openingHours: WEEK,
  });
  expect(added.status).toBe(201);
  const clinicId = added.body.id;
  expect(await prisma.clinicOpeningHour.count({ where: { clinicId } })).toBe(7);

  // A doctor linked to it.
  const service = await prisma.service.findFirstOrThrow({ where: { isActive: true } });
  const type = await prisma.consultationType.findFirstOrThrow({ where: { isActive: true } });
  const doctorUser = await prisma.user.create({
    data: {
      roleId: (await prisma.role.findUniqueOrThrow({ where: { code: 'DOCTOR' } })).id,
      fullName: `Dr CC55 ${t}`,
      email: `doctor.${t}@cc55.test`,
      emailVerifiedAt: new Date(),
      doctor: {
        create: {
          specialisationId: service.specialisationId,
          slmcNumber: `CC55-${t}`,
          mobileNumber: '0711234567',
        },
      },
    },
    include: { doctor: true },
  });
  const doctorId = doctorUser.doctor.id;
  await prisma.doctorClinic.create({ data: { doctorId, clinicId } });

  // The list counts the active doctor (filtered relation count).
  const list = await agent.get('/api/admin/clinics?status=ACTIVE');
  expect(list.body.find((c) => c.id === clinicId)).toMatchObject({ doctorCount: 1 });

  // UC-44: a session 09:00-10:00 in 15-minute slots.
  const session = { clinicId, date: DAY, startTime: '09:00', endTime: '10:00', slotLength: 15 };
  const created = await send(agent, 'post', '/admin/sessions', { doctorId, ...session });
  expect(created.status).toBe(201);
  const sessionId = created.body.id;
  expect(await prisma.timeSlot.count({ where: { sessionId, isActive: true } })).toBe(4);

  // FR-ADM-17: an overlapping session is refused.
  const overlap = await send(agent, 'post', '/admin/sessions', {
    doctorId,
    ...session,
    startTime: '09:30',
    endTime: '11:00',
  });
  expect(overlap.status).toBe(409);
  expect(overlap.body.error.code).toBe('SESSION_OVERLAP');

  // FR-ADM-17: outside the opening hours is refused.
  const late = await send(agent, 'post', '/admin/sessions', {
    doctorId,
    ...session,
    startTime: '16:30',
    endTime: '17:30',
  });
  expect(late.status).toBe(400);

  // A patient books the 09:15 slot.
  const patient = await createPatient();
  const slot = await prisma.timeSlot.findFirstOrThrow({
    where: { sessionId, startsAt: parseColomboDateTime(DAY, '09:15') },
  });
  const appointment = await prisma.appointment.create({
    data: {
      reference: `CC55-${t}`,
      patientId: patient.patient.id,
      timeSlotId: slot.id,
      serviceId: service.id,
      consultationTypeId: type.id,
      status: 'Confirmed',
      confirmedAt: new Date(),
      serviceNameSnapshot: service.name,
      feeSnapshot: '2500.00',
      activeAllocation: { create: { timeSlotId: slot.id } },
    },
  });

  // FR-ADM-19: shortening to 09:00-09:15 would remove the booked slot, so nothing changes.
  const shorter = await send(agent, 'patch', `/admin/sessions/${sessionId}`, {
    ...session,
    endTime: '09:15',
  });
  expect(shorter.status).toBe(409);
  expect(shorter.body.error.code).toBe('BOOKED_SLOTS_AFFECTED');
  expect(shorter.body.error.details.affectedAppointments[0].appointment.id).toBe(appointment.id);
  expect(await prisma.timeSlot.count({ where: { sessionId, isActive: true } })).toBe(4);

  // The affected list for that change shows the booked appointment.
  const affected = await agent.get(
    `/api/admin/sessions/${sessionId}/affected-appointments?appointmentIds=${appointment.id}`,
  );
  expect(affected.body.map((a) => a.id)).toEqual([appointment.id]);

  // Shortening to 09:00-09:30 keeps the booked slot: same session, two slots switched off.
  const kept = await send(agent, 'patch', `/admin/sessions/${sessionId}`, {
    ...session,
    endTime: '09:30',
  });
  expect(kept.status).toBe(200);
  expect(kept.body.id).toBe(sessionId);
  expect(await prisma.timeSlot.count({ where: { sessionId, isActive: true } })).toBe(2);
  expect(await prisma.slotAllocation.count({ where: { timeSlotId: slot.id } })).toBe(1);

  // FR-ADM-15: the clinic cannot be deactivated while the appointment is in the future.
  const refused = await send(agent, 'post', `/admin/clinics/${clinicId}/deactivate`);
  expect(refused.status).toBe(409);
  expect(refused.body.error.code).toBe('FUTURE_APPOINTMENTS');

  // UC-40: cancel it, then deactivate. The clinic's future session and slots end.
  const cancelled = await send(agent, 'post', `/admin/appointments/${appointment.id}/cancel`, {
    expectedStatus: 'Confirmed',
  });
  expect(cancelled.status).toBe(200);
  const closed = await send(agent, 'post', `/admin/clinics/${clinicId}/deactivate`);
  expect(closed.status).toBe(200);
  expect(closed.body.status).toBe('DEACTIVATED');
  expect((await prisma.session.findUniqueOrThrow({ where: { id: sessionId } })).isActive).toBe(
    false,
  );
  expect(await prisma.timeSlot.count({ where: { sessionId, isActive: true } })).toBe(0);
  // Doctor-clinic link and history are kept (UC-42 3a.4).
  expect(await prisma.doctorClinic.count({ where: { doctorId, clinicId } })).toBe(1);

  const audit = await prisma.auditLog.findMany({
    where: {
      recordType: { in: ['Clinic', 'Session'] },
      recordId: { in: [String(clinicId), String(sessionId)] },
    },
    select: { action: true },
  });
  expect(audit.map((a) => a.action).sort()).toEqual([
    'CLINIC_CREATED',
    'CLINIC_DEACTIVATED',
    'SESSION_CREATED',
    'SESSION_UPDATED',
  ]);
});
