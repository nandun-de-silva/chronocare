// CC-106 on real MySQL: a doctor opens their own appointment (FR-DOC-03), marks it
// Completed (FR-DOC-04, built in CC-62) and writes one private note (FR-DOC-05).
// Another doctor's appointment, and Pending or Cancelled ones, answer 404 (FR-RBAC-07,
// security design 5.3). Views and notes are audited without the note text (SEC-LOG-02/03).
const crypto = require('crypto');
const { prisma, tag, createPatient, createBookingFixture } = require('./helpers');

const { doctorDashboardService } = require('../../src/services/doctor-dashboard.service');
const { consultationNoteService } = require('../../src/services/consultation-note.service');

afterAll(() => prisma.$disconnect());

const HOUR = 60 * 60 * 1000;

// A doctor with one clinic, service and type (helpers), plus a user ID to act as.
async function doctor() {
  const f = await createBookingFixture();
  const user = await prisma.user.findFirstOrThrow({
    where: { doctor: { id: f.session.doctorId } },
  });
  return { f, doctorId: f.session.doctorId, actor: { userId: user.id, role: 'DOCTOR' } };
}

// An appointment for the patient in a new one-slot session of that doctor.
async function appointment(d, patient, status, startsAt) {
  const endsAt = new Date(startsAt.getTime() + 15 * 60000);
  const session = await prisma.session.create({
    data: {
      doctorId: d.doctorId,
      clinicId: d.f.clinic.id,
      startsAt,
      endsAt,
      slotLength: 15,
      timeSlots: { create: { startsAt, endsAt } },
    },
    include: { timeSlots: true },
  });
  return prisma.appointment.create({
    data: {
      reference: `CC-T-${tag()}`,
      patientId: patient.patient.id,
      timeSlotId: session.timeSlots[0].id,
      serviceId: d.f.service.id,
      consultationTypeId: d.f.consultationType.id,
      status,
      serviceNameSnapshot: d.f.service.name,
      feeSnapshot: '2500.00',
      reason: `Reason ${tag()}`,
      confirmedAt: status === 'Pending' ? null : new Date(),
    },
  });
}

const audits = (userId, action) =>
  prisma.auditLog.findMany({ where: { userId, action }, orderBy: { id: 'asc' } });

test('TC-DOC-03 TC-RBAC-07 the treating doctor sees permitted details and earlier visits with them only', async () => {
  const a = await doctor();
  const b = await doctor();
  const patient = await createPatient();
  const now = Date.now();

  const earlierWithA = await appointment(a, patient, 'Completed', new Date(now - 72 * HOUR));
  await appointment(b, patient, 'Completed', new Date(now - 48 * HOUR)); // other doctor
  await appointment(a, patient, 'Cancelled', new Date(now - 30 * HOUR)); // gives no access
  const today = await appointment(a, patient, 'Confirmed', new Date(now - HOUR));

  const seen = await doctorDashboardService.getAppointment({
    doctorId: a.doctorId,
    appointmentId: today.id,
    actor: a.actor,
  });

  expect(seen.patient).toEqual({
    id: patient.patient.id,
    name: patient.fullName,
    mobileNumber: '0771234567',
  });
  expect(seen.reason).toBe(today.reason);
  expect(seen.previousAppointments.map((p) => p.id)).toEqual([earlierWithA.id]);
  expect(seen.canComplete).toBe(true);
  expect(JSON.stringify(seen)).not.toContain(patient.email);
  expect(JSON.stringify(seen)).not.toContain(patient.patient.nicNumber);

  const viewed = await audits(a.actor.userId, 'PATIENT_RECORD_VIEWED');
  expect(viewed).toHaveLength(1);
  expect(viewed[0]).toMatchObject({ recordType: 'Patient', recordId: String(patient.patient.id) });
});

test('TC-RBAC-07 another doctor, a Pending hold and a Cancelled appointment all answer 404', async () => {
  const a = await doctor();
  const b = await doctor();
  const patient = await createPatient();
  const confirmed = await appointment(a, patient, 'Confirmed', new Date(Date.now() + 2 * HOUR));
  const pending = await appointment(a, patient, 'Pending', new Date(Date.now() + 3 * HOUR));
  const cancelled = await appointment(a, patient, 'Cancelled', new Date(Date.now() + 4 * HOUR));

  const open = (d, appt) =>
    doctorDashboardService.getAppointment({
      doctorId: d.doctorId,
      appointmentId: appt.id,
      actor: d.actor,
    });

  await expect(open(b, confirmed)).rejects.toMatchObject({ status: 404 });
  await expect(open(a, pending)).rejects.toMatchObject({ status: 404 });
  await expect(open(a, cancelled)).rejects.toMatchObject({ status: 404 });
  expect(await audits(b.actor.userId, 'PATIENT_RECORD_VIEWED')).toHaveLength(0);
});

test('TC-DOC-04 TC-DOC-05 complete, then one note; a second note and another doctor are refused', async () => {
  const a = await doctor();
  const b = await doctor();
  const patient = await createPatient();
  const appt = await appointment(a, patient, 'Confirmed', new Date(Date.now() - HOUR));
  const text = `Note ${crypto.randomBytes(6).toString('hex')}`;
  const write = (d, notes) =>
    consultationNoteService.createNote({
      doctorId: d.doctorId,
      appointmentId: appt.id,
      actor: d.actor,
      data: { notes },
    });

  // A note before completion is refused.
  await expect(write(a, text)).rejects.toMatchObject({ status: 409 });

  await doctorDashboardService.completeAppointment({
    doctorId: a.doctorId,
    appointmentId: appt.id,
    actor: a.actor,
  });

  const note = await write(a, text);
  expect(note.notes).toBe(text);
  await expect(write(a, 'A second note')).rejects.toMatchObject({
    status: 409,
    code: 'NOTE_ALREADY_EXISTS',
  });
  await expect(write(b, 'Not my patient')).rejects.toMatchObject({ status: 404 });
  expect(await prisma.consultationNote.count({ where: { appointmentId: appt.id } })).toBe(1);

  // The treating doctor reads it back; the read is audited (SEC-DATA-03, SEC-LOG-02).
  const read = await consultationNoteService.getNote({
    doctorId: a.doctorId,
    appointmentId: appt.id,
    actor: a.actor,
  });
  expect(read.notes).toBe(text);
  await expect(
    consultationNoteService.getNote({
      doctorId: b.doctorId,
      appointmentId: appt.id,
      actor: b.actor,
    }),
  ).rejects.toMatchObject({ status: 404 });

  const viewed = await audits(a.actor.userId, 'NOTE_VIEWED:TREATING');
  expect(viewed).toEqual([
    expect.objectContaining({ recordType: 'ConsultationNote', recordId: String(note.id) }),
  ]);
  expect(await audits(a.actor.userId, 'PATIENT_RECORD_CHANGED')).toHaveLength(1);

  // The note text is never copied into the audit log (SEC-LOG-03).
  const anyAudit = await prisma.auditLog.count({ where: { recordId: { contains: text } } });
  expect(anyAudit).toBe(0);
});
