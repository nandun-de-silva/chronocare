// CC-92: a booking and a deactivation of its doctor or service can never overlap.
// Runs on real MySQL, because the point is how InnoDB row locks behave.
const { prisma, createPatient, createBookingFixture } = require('./helpers');

const { createPendingBooking, confirmBooking } = require('../../src/services/booking.service');
const { deactivateDoctor } = require('../../src/services/admin-doctors.service');

afterAll(() => prisma.$disconnect());

const WAIT_MS = 600;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function requestBooking(fixture, user) {
  return createPendingBooking({
    patientId: user.patient.id,
    userId: user.id,
    timeSlotId: fixture.slot.id,
    serviceId: fixture.service.id,
    consultationTypeId: fixture.consultationType.id,
  });
}

// Plays the administrator's deactivation: lock the row FOR UPDATE (as CC-45, CC-46 and
// CC-55 do), start a booking while the lock is held, then deactivate and commit.
async function bookDuringDeactivation(table, id, fixture, patient) {
  let booking;
  let bookingStarted;

  await prisma.$transaction(
    async (tx) => {
      // SELECT returns rows, so use $queryRawUnsafe rather than $executeRawUnsafe.
      await tx.$queryRawUnsafe(`SELECT id FROM \`${table}\` WHERE id = ? FOR UPDATE`, id);

      bookingStarted = Date.now();
      booking = requestBooking(fixture, patient).then(
        (value) => ({ ok: true, value, waitedMs: Date.now() - bookingStarted }),
        (error) => ({ ok: false, error, waitedMs: Date.now() - bookingStarted }),
      );

      // Give the booking time to reach its FOR SHARE lock and wait there.
      await sleep(WAIT_MS);
      await tx.$executeRawUnsafe(`UPDATE \`${table}\` SET isActive = false WHERE id = ?`, id);
    },
    { timeout: 10000 },
  );

  return booking;
}

test('a booking started during a doctor deactivation waits, then is refused', async () => {
  const fixture = await createBookingFixture();
  const patient = await createPatient();

  const result = await bookDuringDeactivation('Doctor', fixture.session.doctorId, fixture, patient);

  expect(result.ok).toBe(false);
  expect(result.error).toMatchObject({ code: 'DOCTOR_NOT_AVAILABLE' });
  // It really waited for the lock instead of reading the old "active" value.
  expect(result.waitedMs).toBeGreaterThanOrEqual(WAIT_MS - 100);
  expect(await prisma.appointment.count({ where: { timeSlotId: fixture.slot.id } })).toBe(0);
});

test('a booking started during a service deactivation waits, then is refused', async () => {
  const fixture = await createBookingFixture();
  const patient = await createPatient();

  try {
    const result = await bookDuringDeactivation('Service', fixture.service.id, fixture, patient);

    expect(result.ok).toBe(false);
    expect(result.error).toMatchObject({ code: 'SERVICE_NOT_AVAILABLE' });
    expect(result.waitedMs).toBeGreaterThanOrEqual(WAIT_MS - 100);
    expect(await prisma.appointment.count({ where: { timeSlotId: fixture.slot.id } })).toBe(0);
  } finally {
    // The service is shared seed data: switch it back on for the other tests.
    await prisma.service.update({ where: { id: fixture.service.id }, data: { isActive: true } });
  }
});

test('a hold made before the doctor is deactivated cannot be confirmed afterwards', async () => {
  const fixture = await createBookingFixture();
  const patient = await createPatient();
  const admin = await prisma.user.findFirstOrThrow({ where: { role: { code: 'ADMIN' } } });

  const hold = await requestBooking(fixture, patient);

  // The hold is Pending, so it is not a "future appointment" and does not block this.
  await deactivateDoctor(fixture.session.doctorId, { actor: { userId: admin.id }, ip: null });

  await expect(
    confirmBooking({ appointmentId: hold.id, patientId: patient.patient.id, userId: patient.id }),
  ).rejects.toMatchObject({ code: 'BOOKING_NO_LONGER_AVAILABLE' });

  const saved = await prisma.appointment.findUniqueOrThrow({ where: { id: hold.id } });
  expect(saved.status).toBe('Pending');
  expect(saved.confirmedAt).toBeNull();
});

test('bookings for the same doctor do not block each other', async () => {
  const fixture = await createBookingFixture();
  // A second slot in the same session, so both bookings lock the same doctor row.
  const extraSlot = await prisma.timeSlot.create({
    data: {
      sessionId: fixture.session.id,
      startsAt: new Date(fixture.slot.startsAt.getTime() - 15 * 60 * 1000),
      endsAt: fixture.slot.startsAt,
    },
  });
  await prisma.session.update({
    where: { id: fixture.session.id },
    data: { startsAt: extraSlot.startsAt },
  });
  const [p1, p2] = await Promise.all([createPatient(), createPatient()]);

  const results = await Promise.allSettled([
    requestBooking(fixture, p1),
    requestBooking({ ...fixture, slot: extraSlot }, p2),
  ]);

  expect(results.map((r) => r.status)).toEqual(['fulfilled', 'fulfilled']);
});
