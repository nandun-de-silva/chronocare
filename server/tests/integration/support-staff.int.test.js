// CC-52 on real MySQL: staff replies and status changes, the clinic scope, the reopen
// window and the automatic close after 7 days.
const { prisma, tag, createPatient } = require('./helpers');

const staff = require('../../src/services/support-staff.service');

afterAll(() => prisma.$disconnect());

const DAY = 24 * 60 * 60 * 1000;

async function receptionistFor(clinicId) {
  const role = await prisma.role.findUniqueOrThrow({ where: { code: 'RECEPTIONIST' } });
  const t = tag();
  const user = await prisma.user.create({
    data: {
      roleId: role.id,
      fullName: `Reception ${t}`,
      email: `reception.${t}@cc52.test`,
      emailVerifiedAt: new Date(),
      receptionistClinics: { create: { clinicId } },
    },
  });
  return { userId: user.id, role: 'RECEPTIONIST', clinicIds: [clinicId] };
}

async function requestAt(clinicId, patient, extra = {}) {
  return prisma.supportRequest.create({
    data: {
      reference: `SR-T-${tag()}`,
      userId: patient.id,
      type: 'INQUIRY',
      clinicId,
      subject: 'Parking',
      description: 'Is there parking near the clinic?',
      ...extra,
    },
  });
}

const patientActor = (p) => ({ userId: p.id, role: 'PATIENT', patientId: p.patient.id });

test('a receptionist replies: In Progress, the patient is told, the audit row is written', async () => {
  const [clinic] = await prisma.clinic.findMany({ where: { isActive: true }, take: 1 });
  const patient = await createPatient();
  const reception = await receptionistFor(clinic.id);
  const request = await requestAt(clinic.id, patient);

  const result = await staff.addReply(reception, request.id, 'Yes, behind the building.');

  expect(result.status).toBe('IN_PROGRESS');
  const view = await staff.getForStaff(reception, request.id);
  expect(view.replies.map((r) => r.message)).toEqual(['Yes, behind the building.']);
  const notices = await prisma.notification.findMany({
    where: { userId: patient.id, type: 'SUPPORT_REPLY' },
  });
  expect(notices.map((n) => n.channel).sort()).toEqual(['EMAIL', 'IN_APP']);
  // The notice never quotes the reply.
  for (const n of notices) expect(n.message).not.toContain('behind the building');
  expect(
    await prisma.auditLog.count({
      where: { action: 'SUPPORT_REPLY_ADDED', recordId: String(request.id) },
    }),
  ).toBe(1);
});

test("another clinic's request answers 404 for a receptionist", async () => {
  const clinics = await prisma.clinic.findMany({ where: { isActive: true }, take: 2 });
  const patient = await createPatient();
  const reception = await receptionistFor(clinics[0].id);
  const elsewhere = await requestAt(clinics[1].id, patient);
  const noClinic = await requestAt(null, patient);

  for (const id of [elsewhere.id, noClinic.id]) {
    await expect(staff.getForStaff(reception, id)).rejects.toMatchObject({ status: 404 });
    await expect(staff.addReply(reception, id, 'Hi')).rejects.toMatchObject({ status: 404 });
    await expect(staff.changeStatus(reception, id, 'RESOLVED')).rejects.toMatchObject({
      status: 404,
    });
  }
  const list = await staff.listForStaff(reception, {});
  expect(list.items.map((r) => r.id)).not.toContain(elsewhere.id);
});

test('status changes follow the allowed transitions; Closed is final', async () => {
  const [clinic] = await prisma.clinic.findMany({ where: { isActive: true }, take: 1 });
  const patient = await createPatient();
  const reception = await receptionistFor(clinic.id);
  const request = await requestAt(clinic.id, patient);

  await staff.changeStatus(reception, request.id, 'RESOLVED');
  await expect(staff.changeStatus(reception, request.id, 'OPEN')).rejects.toMatchObject({
    code: 'INVALID_STATUS_CHANGE',
  });
  await staff.changeStatus(reception, request.id, 'CLOSED');
  await expect(staff.changeStatus(reception, request.id, 'IN_PROGRESS')).rejects.toMatchObject({
    code: 'INVALID_STATUS_CHANGE',
  });
  await expect(staff.addReply(patientActor(patient), request.id, 'One more')).rejects.toMatchObject(
    { code: 'REQUEST_CLOSED' },
  );
});

test('the patient can reopen a Resolved request within 7 days, not after', async () => {
  const [clinic] = await prisma.clinic.findMany({ where: { isActive: true }, take: 1 });
  const patient = await createPatient();
  const recent = await requestAt(clinic.id, patient, {
    status: 'RESOLVED',
    resolvedAt: new Date(Date.now() - 6 * DAY),
  });
  const old = await requestAt(clinic.id, patient, {
    status: 'RESOLVED',
    resolvedAt: new Date(Date.now() - 8 * DAY),
  });

  await staff.reopen(patientActor(patient), recent.id);
  expect((await prisma.supportRequest.findUniqueOrThrow({ where: { id: recent.id } })).status).toBe(
    'OPEN',
  );
  await expect(staff.reopen(patientActor(patient), old.id)).rejects.toMatchObject({
    code: 'REOPEN_WINDOW_PASSED',
  });

  // Another patient cannot reopen it.
  const stranger = await createPatient();
  await expect(staff.reopen(patientActor(stranger), recent.id)).rejects.toMatchObject({
    status: 404,
  });
});

test('a request Resolved more than 7 days ago closes by itself', async () => {
  const [clinic] = await prisma.clinic.findMany({ where: { isActive: true }, take: 1 });
  const patient = await createPatient();
  const old = await requestAt(clinic.id, patient, {
    status: 'RESOLVED',
    resolvedAt: new Date(Date.now() - 8 * DAY),
  });
  const recent = await requestAt(clinic.id, patient, {
    status: 'RESOLVED',
    resolvedAt: new Date(Date.now() - 2 * DAY),
  });

  await staff.closeOldResolved();

  expect((await prisma.supportRequest.findUniqueOrThrow({ where: { id: old.id } })).status).toBe(
    'CLOSED',
  );
  expect((await prisma.supportRequest.findUniqueOrThrow({ where: { id: recent.id } })).status).toBe(
    'RESOLVED',
  );
});

test('escalation puts the request in the administrators’ escalated list', async () => {
  const [clinic] = await prisma.clinic.findMany({ where: { isActive: true }, take: 1 });
  const patient = await createPatient();
  const reception = await receptionistFor(clinic.id);
  const request = await requestAt(clinic.id, patient);
  const admin = await prisma.user.findFirstOrThrow({ where: { role: { code: 'ADMIN' } } });

  await staff.escalate(reception, request.id);
  await expect(staff.escalate(reception, request.id)).rejects.toMatchObject({
    code: 'ALREADY_ESCALATED',
  });

  const list = await staff.listForStaff(
    { userId: admin.id, role: 'ADMIN' },
    { escalated: true, page: 1 },
  );
  expect(list.items.map((r) => r.id)).toContain(request.id);
});

test('the public help page lists active FAQs and clinic contact details', async () => {
  const page = await staff.helpPage();
  expect(page.faqs.length).toBeGreaterThan(0);
  expect(page.clinics[0]).toEqual(
    expect.objectContaining({ phoneNumber: expect.any(String), openingHours: expect.any(Array) }),
  );
});
