// CC-48 on real MySQL: reschedule and cancel keep the slots right when things happen at once.
const { prisma, createPatient, createBookingFixture } = require('./helpers');

const { createPendingBooking, confirmBooking } = require('../../src/services/booking.service');
const changes = require('../../src/services/appointment-change.service');

afterAll(() => prisma.$disconnect());

const MIN = 60 * 1000;
const HOUR = 60 * MIN;

// A fixture with extra 15-minute slots in the same session (same doctor and clinic).
// The session starts `startInHours` from now.
async function sessionWithSlots(count, startInHours = 24) {
  const fixture = await createBookingFixture();
  const first = new Date(Date.now() + startInHours * HOUR);
  first.setUTCSeconds(0, 0);
  const end = new Date(first.getTime() + count * 15 * MIN);
  await prisma.timeSlot.deleteMany({ where: { sessionId: fixture.session.id } });
  await prisma.session.update({
    where: { id: fixture.session.id },
    data: { startsAt: first, endsAt: end },
  });
  const slots = [];
  for (let i = 0; i < count; i += 1) {
    slots.push(
      await prisma.timeSlot.create({
        data: {
          sessionId: fixture.session.id,
          startsAt: new Date(first.getTime() + i * 15 * MIN),
          endsAt: new Date(first.getTime() + (i + 1) * 15 * MIN),
        },
      }),
    );
  }
  return { ...fixture, slots };
}

async function book(fixture, slot, patient) {
  const hold = await createPendingBooking({
    patientId: patient.patient.id,
    userId: patient.id,
    timeSlotId: slot.id,
    serviceId: fixture.service.id,
    consultationTypeId: fixture.consultationType.id,
  });
  await confirmBooking({
    appointmentId: hold.id,
    patientId: patient.patient.id,
    userId: patient.id,
  });
  return hold.id;
}

const actorOf = (patient) => ({
  userId: patient.id,
  role: 'PATIENT',
  patientId: patient.patient.id,
  clinicIds: [],
});

const allocationOf = (appointmentId) =>
  prisma.slotAllocation.findUnique({ where: { appointmentId } });

test('reschedule: same reference, new slot held, old slot free at once (FR-RSC-03, O3)', async () => {
  const f = await sessionWithSlots(3);
  const [patient, other] = await Promise.all([createPatient(), createPatient()]);
  const id = await book(f, f.slots[0], patient);
  const before = await prisma.appointment.findUniqueOrThrow({ where: { id } });

  await changes.reschedule({
    actor: actorOf(patient),
    appointmentId: id,
    newTimeSlotId: f.slots[1].id,
  });

  const after = await prisma.appointment.findUniqueOrThrow({ where: { id } });
  expect(after).toMatchObject({ reference: before.reference, status: 'Rescheduled' });
  expect(after.timeSlotId).toBe(f.slots[1].id);
  expect((await allocationOf(id)).timeSlotId).toBe(f.slots[1].id);
  // Another patient can book the old slot straight away.
  await expect(book(f, f.slots[0], other)).resolves.toEqual(expect.any(Number));

  const history = await prisma.appointmentStatusHistory.findMany({
    where: { appointmentId: id, newStatus: 'Rescheduled' },
  });
  expect(history).toHaveLength(1);
  expect(history[0]).toMatchObject({
    previousTimeSlotId: f.slots[0].id,
    newTimeSlotId: f.slots[1].id,
    changedByUserId: patient.id,
  });
  expect(
    await prisma.auditLog.count({
      where: { action: 'APPOINTMENT_RESCHEDULED', recordId: String(id) },
    }),
  ).toBe(1);
});

test('two patients rescheduling to the same free slot at once: exactly one wins', async () => {
  const f = await sessionWithSlots(3);
  const [p1, p2] = await Promise.all([createPatient(), createPatient()]);
  const a1 = await book(f, f.slots[0], p1);
  const a2 = await book(f, f.slots[1], p2);

  const results = await Promise.allSettled([
    changes.reschedule({ actor: actorOf(p1), appointmentId: a1, newTimeSlotId: f.slots[2].id }),
    changes.reschedule({ actor: actorOf(p2), appointmentId: a2, newTimeSlotId: f.slots[2].id }),
  ]);

  expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
  const lost = results.find((r) => r.status === 'rejected');
  expect(lost.reason).toMatchObject({ code: 'SLOT_TAKEN' });
  expect(await prisma.slotAllocation.count({ where: { timeSlotId: f.slots[2].id } })).toBe(1);

  // The loser keeps its original slot and status (FR-RSC-02).
  const loserId = results[0].status === 'rejected' ? a1 : a2;
  const loserSlot = loserId === a1 ? f.slots[0].id : f.slots[1].id;
  const loser = await prisma.appointment.findUniqueOrThrow({ where: { id: loserId } });
  expect(loser).toMatchObject({ status: 'Confirmed', timeSlotId: loserSlot });
  expect((await allocationOf(loserId)).timeSlotId).toBe(loserSlot);
});

test('a taken slot is refused and the original appointment stays unchanged', async () => {
  const f = await sessionWithSlots(2);
  const [p1, p2] = await Promise.all([createPatient(), createPatient()]);
  const a1 = await book(f, f.slots[0], p1);
  await book(f, f.slots[1], p2);

  await expect(
    changes.reschedule({ actor: actorOf(p1), appointmentId: a1, newTimeSlotId: f.slots[1].id }),
  ).rejects.toMatchObject({ code: 'SLOT_TAKEN' });

  expect(await prisma.appointment.findUniqueOrThrow({ where: { id: a1 } })).toMatchObject({
    status: 'Confirmed',
    timeSlotId: f.slots[0].id,
  });
});

test("the patient's other appointment at the new time is an overlap", async () => {
  const f = await sessionWithSlots(2);
  const g = await createBookingFixture(); // another doctor, same time as f.slots[1]
  await prisma.timeSlot.update({
    where: { id: g.slot.id },
    data: { startsAt: f.slots[1].startsAt, endsAt: f.slots[1].endsAt },
  });
  await prisma.session.update({
    where: { id: g.session.id },
    data: { startsAt: f.slots[1].startsAt, endsAt: f.slots[1].endsAt },
  });
  const patient = await createPatient();
  const id = await book(f, f.slots[0], patient);
  await book(g, { id: g.slot.id }, patient);

  await expect(
    changes.reschedule({
      actor: actorOf(patient),
      appointmentId: id,
      newTimeSlotId: f.slots[1].id,
    }),
  ).rejects.toMatchObject({ code: 'PATIENT_APPOINTMENT_OVERLAP' });
});

test("another patient's appointment answers 404 for both changes", async () => {
  const f = await sessionWithSlots(2);
  const [owner, stranger] = await Promise.all([createPatient(), createPatient()]);
  const id = await book(f, f.slots[0], owner);

  await expect(
    changes.reschedule({
      actor: actorOf(stranger),
      appointmentId: id,
      newTimeSlotId: f.slots[1].id,
    }),
  ).rejects.toMatchObject({ status: 404 });
  await expect(
    changes.cancel({ actor: actorOf(stranger), appointmentId: id, reason: 'Not mine' }),
  ).rejects.toMatchObject({ status: 404 });
  expect((await prisma.appointment.findUniqueOrThrow({ where: { id } })).status).toBe('Confirmed');
});

test('inside 2 hours the patient cannot change it online (FR-RSC-06)', async () => {
  const f = await sessionWithSlots(2, 1.5);
  const patient = await createPatient();
  const id = await book(f, f.slots[0], patient);

  await expect(
    changes.reschedule({
      actor: actorOf(patient),
      appointmentId: id,
      newTimeSlotId: f.slots[1].id,
    }),
  ).rejects.toMatchObject({ code: 'TOO_LATE_TO_CHANGE' });
  await expect(
    changes.cancel({ actor: actorOf(patient), appointmentId: id, reason: 'Late' }),
  ).rejects.toMatchObject({ code: 'TOO_LATE_TO_CHANGE' });
});

test('cancel: who and why recorded, slot free at once, cannot be cancelled again', async () => {
  const f = await sessionWithSlots(1);
  const [patient, other] = await Promise.all([createPatient(), createPatient()]);
  const id = await book(f, f.slots[0], patient);

  await changes.cancel({ actor: actorOf(patient), appointmentId: id, reason: 'Feeling better' });

  expect(await prisma.appointment.findUniqueOrThrow({ where: { id } })).toMatchObject({
    status: 'Cancelled',
    cancellationSource: 'PATIENT',
    cancelledByUserId: patient.id,
    cancellationReason: 'Feeling better',
  });
  expect(await allocationOf(id)).toBeNull();
  await expect(book(f, f.slots[0], other)).resolves.toEqual(expect.any(Number));
  await expect(
    changes.cancel({ actor: actorOf(patient), appointmentId: id, reason: 'Again' }),
  ).rejects.toMatchObject({ code: 'APPOINTMENT_NOT_CHANGEABLE' });

  const notices = await prisma.notification.findMany({
    where: { appointmentId: id, type: 'APPOINTMENT_CANCELLED', channel: 'IN_APP' },
  });
  expect(notices).toHaveLength(2);
  for (const n of notices) expect(n.message).not.toContain('Feeling better');
});
