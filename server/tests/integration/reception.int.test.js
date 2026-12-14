// CC-54 on real MySQL: a receptionist registers a walk-in, books for them, marks arrival
// and completion; another clinic's appointment answers 404; double booking is refused.
const { prisma, tag, createPatient, createBookingFixture } = require('./helpers');

const reception = require('../../src/services/reception.service');
const changes = require('../../src/services/appointment-change.service');

afterAll(() => prisma.$disconnect());

async function receptionistAt(clinicId) {
  const role = await prisma.role.findUniqueOrThrow({ where: { code: 'RECEPTIONIST' } });
  const t = tag();
  const user = await prisma.user.create({
    data: {
      roleId: role.id,
      fullName: `Reception ${t}`,
      email: `reception.${t}@cc54.test`,
      emailVerifiedAt: new Date(),
      receptionistClinics: { create: { clinicId } },
    },
  });
  return { userId: user.id, role: 'RECEPTIONIST', clinicIds: [clinicId] };
}

const booking = (f, patientId) => ({
  patientId,
  timeSlotId: f.slot.id,
  serviceId: f.service.id,
  consultationTypeId: f.consultationType.id,
});

test('walk-in registered, booked (Confirmed at once), shown on the day view, arrived, completed', async () => {
  const f = await createBookingFixture();
  const actor = await receptionistAt(f.clinic.id);
  const t = tag();

  const walkIn = await reception.registerWalkIn(actor, {
    fullName: `Walk In ${t}`,
    email: `walkin.${t}@cc54.test`,
    mobileNumber: '0771234567',
    nicNumber: String(200000000000 + Math.floor(Math.random() * 1e9)),
    privacyConsent: true,
  });
  const user = await prisma.user.findFirstOrThrow({ where: { patient: { id: walkIn.id } } });
  expect(user.passwordHash).toBeNull(); // set later through the setup link
  expect(
    await prisma.accountToken.count({ where: { userId: user.id, purpose: 'ACCOUNT_SETUP' } }),
  ).toBe(1);

  // The walk-in has not verified an email yet, and reception can still book (FR-REC-04, 06).
  const booked = await reception.bookForPatient(actor, booking(f, walkIn.id));
  expect(booked.status).toBe('Confirmed');
  const history = await prisma.appointmentStatusHistory.findFirstOrThrow({
    where: { appointmentId: booked.id },
  });
  expect(history).toMatchObject({ newStatus: 'Confirmed', changedByUserId: actor.userId });

  const day = await reception.dayView(actor, {}, new Date(f.slot.startsAt.getTime() - 60000));
  expect(day.appointments.map((a) => a.id)).toContain(booked.id);

  // Arrival and completion happen on the day, from the start time.
  const during = new Date(f.slot.startsAt.getTime() + 60000);
  await reception.markArrived(actor, booked.id, {}, during);
  await reception.undoArrival(actor, booked.id, {});
  await reception.markArrived(actor, booked.id, {}, during);
  await reception.complete(actor, booked.id, {}, during);
  expect((await prisma.appointment.findUniqueOrThrow({ where: { id: booked.id } })).status).toBe(
    'Completed',
  );

  const actions = (
    await prisma.auditLog.findMany({ where: { userId: actor.userId }, orderBy: { id: 'asc' } })
  ).map((a) => a.action);
  expect(actions).toEqual([
    'WALK_IN_REGISTERED',
    'APPOINTMENT_BOOKED_BY_RECEPTION',
    'PATIENT_ARRIVED',
    'PATIENT_ARRIVAL_UNDONE',
    'PATIENT_ARRIVED',
    'APPOINTMENT_COMPLETED_BY_RECEPTION',
  ]);
});

test('a walk-in with an email or NIC that is already registered is refused', async () => {
  const f = await createBookingFixture();
  const actor = await receptionistAt(f.clinic.id);
  const existing = await createPatient();
  await expect(
    reception.registerWalkIn(actor, {
      fullName: 'Someone Else',
      email: existing.email,
      mobileNumber: '0771234567',
      nicNumber: String(200000000000 + Math.floor(Math.random() * 1e9)),
      privacyConsent: true,
    }),
  ).rejects.toMatchObject({ code: 'PATIENT_EXISTS' });
});

test('double booking is refused for reception too (FR-REC-05)', async () => {
  const f = await createBookingFixture();
  const actor = await receptionistAt(f.clinic.id);
  const [p1, p2] = await Promise.all([createPatient(), createPatient()]);

  const results = await Promise.allSettled([
    reception.bookForPatient(actor, booking(f, p1.patient.id)),
    reception.bookForPatient(actor, booking(f, p2.patient.id)),
  ]);
  expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
  expect(results.find((r) => r.status === 'rejected').reason).toMatchObject({ code: 'SLOT_TAKEN' });
});

test("another clinic's appointment answers 404 and its slots cannot be booked", async () => {
  const f = await createBookingFixture();
  const other = await prisma.clinic.findFirstOrThrow({
    where: { isActive: true, id: { not: f.clinic.id } },
  });
  const outsider = await receptionistAt(other.id);
  const insider = await receptionistAt(f.clinic.id);
  const patient = await createPatient();

  await expect(
    reception.bookForPatient(outsider, booking(f, patient.patient.id)),
  ).rejects.toMatchObject({ code: 'SLOT_NOT_AVAILABLE' });

  const booked = await reception.bookForPatient(insider, booking(f, patient.patient.id));
  await expect(reception.getAppointment(outsider, booked.id)).rejects.toMatchObject({
    status: 404,
  });
  await expect(reception.markArrived(outsider, booked.id)).rejects.toMatchObject({ status: 404 });
  await expect(
    changes.cancel({ actor: outsider, appointmentId: booked.id, reason: 'Not mine' }),
  ).rejects.toMatchObject({ status: 404 });

  // The right receptionist can cancel it, with a reason (FR-REC-08).
  await changes.cancel({ actor: insider, appointmentId: booked.id, reason: 'Patient phoned' });
  expect(await prisma.appointment.findUniqueOrThrow({ where: { id: booked.id } })).toMatchObject({
    status: 'Cancelled',
    cancellationSource: 'RECEPTIONIST',
  });
});

test('search finds a patient by NIC and phone, and masks the NIC', async () => {
  const patient = await createPatient();
  const desk = await receptionistAt((await createBookingFixture()).clinic.id);
  const byNic = await reception.searchPatients(desk, patient.patient.nicNumber);
  expect(byNic.map((p) => p.id)).toContain(patient.patient.id);
  const found = byNic.find((p) => p.id === patient.patient.id);
  expect(found.idNumber).toBe(`••••${patient.patient.nicNumber.slice(-4)}`);
  expect(JSON.stringify(found)).not.toContain(patient.patient.nicNumber);
});

test('the schedule view lists sessions at my clinics with free and booked slots', async () => {
  const f = await createBookingFixture();
  const actor = await receptionistAt(f.clinic.id);
  const patient = await createPatient();
  await reception.bookForPatient(actor, booking(f, patient.patient.id));

  const view = await reception.schedules(actor, {}, new Date(f.slot.startsAt.getTime() - 60000));
  const session = view.sessions.find((s) => s.id === f.session.id);
  expect(session.slots).toEqual([expect.objectContaining({ id: f.slot.id, free: false })]);
});
