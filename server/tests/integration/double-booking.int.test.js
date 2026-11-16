// One appointment per slot, enforced by MySQL (CC-88).
// CC-3 FR-BOOK-05 ("including simultaneous requests"), CC-10 NFR-MNT-05.
// A mock cannot show this: only the real unique key on SlotAllocation.timeSlotId
// stops two requests that both saw the slot as free.
const {
  prisma,
  isUniqueViolation,
  createPatient,
  createBookingFixture,
  bookSlot,
} = require('./helpers');

afterAll(() => prisma.$disconnect());

test('two patients booking the same slot at the same moment: exactly one succeeds', async () => {
  const fixture = await createBookingFixture();
  const [p1, p2] = await Promise.all([createPatient(), createPatient()]);

  const results = await Promise.allSettled([
    bookSlot({ ...fixture, patientId: p1.patient.id }),
    bookSlot({ ...fixture, patientId: p2.patient.id }),
  ]);

  const won = results.filter((r) => r.status === 'fulfilled');
  const lost = results.filter((r) => r.status === 'rejected');
  expect(won).toHaveLength(1);
  expect(lost).toHaveLength(1);
  expect(isUniqueViolation(lost[0].reason)).toBe(true);

  // The slot has one allocation, and the losing appointment was rolled back with it.
  expect(await prisma.slotAllocation.count({ where: { timeSlotId: fixture.slot.id } })).toBe(1);
  expect(await prisma.appointment.count({ where: { timeSlotId: fixture.slot.id } })).toBe(1);
});

test('a slot that is already booked cannot be booked again', async () => {
  const fixture = await createBookingFixture();
  const [p1, p2] = await Promise.all([createPatient(), createPatient()]);

  await bookSlot({ ...fixture, patientId: p1.patient.id });
  await expect(bookSlot({ ...fixture, patientId: p2.patient.id })).rejects.toMatchObject({
    code: 'P2002',
  });
  expect(await prisma.appointment.count({ where: { timeSlotId: fixture.slot.id } })).toBe(1);
});
