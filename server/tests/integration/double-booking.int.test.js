const { prisma, createPatient, createBookingFixture } = require('./helpers');

const { createPendingBooking } = require('../../src/services/booking.service');

afterAll(() => prisma.$disconnect());

function requestBooking(fixture, user) {
  return createPendingBooking({
    patientId: user.patient.id,
    userId: user.id,
    timeSlotId: fixture.slot.id,
    serviceId: fixture.service.id,
    consultationTypeId: fixture.consultationType.id,
    reason: 'Automated MySQL concurrency test.',
  });
}

test('two patients booking the same slot simultaneously: exactly one succeeds', async () => {
  const fixture = await createBookingFixture();
  const [patientOne, patientTwo] = await Promise.all([createPatient(), createPatient()]);

  const results = await Promise.allSettled([
    requestBooking(fixture, patientOne),
    requestBooking(fixture, patientTwo),
  ]);

  const successful = results.filter((result) => result.status === 'fulfilled');
  const rejected = results.filter((result) => result.status === 'rejected');

  expect(successful).toHaveLength(1);
  expect(rejected).toHaveLength(1);
  expect(rejected[0].reason).toMatchObject({
    code: 'SLOT_TAKEN',
  });

  // Confirm that MySQL contains exactly one allocation and one appointment
  // for the contested slot.
  expect(
    await prisma.slotAllocation.count({
      where: { timeSlotId: fixture.slot.id },
    }),
  ).toBe(1);

  expect(
    await prisma.appointment.count({
      where: { timeSlotId: fixture.slot.id },
    }),
  ).toBe(1);
});

test('a slot that is already booked cannot be booked by another patient', async () => {
  const fixture = await createBookingFixture();
  const [patientOne, patientTwo] = await Promise.all([createPatient(), createPatient()]);

  await requestBooking(fixture, patientOne);

  await expect(requestBooking(fixture, patientTwo)).rejects.toMatchObject({
    code: 'SLOT_TAKEN',
  });

  expect(
    await prisma.appointment.count({
      where: { timeSlotId: fixture.slot.id },
    }),
  ).toBe(1);
});
