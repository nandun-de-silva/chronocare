// A failed transaction leaves nothing half-saved (CC-88).
// CC-10 NFR-AVL-02, CC-2 FR-DUP-04. Registration (CC-32) and booking (CC-41) both rely
// on prisma.$transaction rolling back every step when a later step fails.
const { prisma, tag, createPatient } = require('./helpers');

afterAll(() => prisma.$disconnect());

test('if the patient row fails, the user row from the same transaction is not saved', async () => {
  const existing = await createPatient();
  const email = `rollback.${tag()}@cc88.test`;
  const patientRole = await prisma.role.findUniqueOrThrow({ where: { code: 'PATIENT' } });

  const attempt = prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: { roleId: patientRole.id, fullName: 'Half Saved', email },
    });
    // Step 2 fails: this NIC already belongs to another patient.
    await tx.patient.create({
      data: {
        userId: user.id,
        mobileNumber: '0771234567',
        nicNumber: existing.patient.nicNumber,
      },
    });
  });

  await expect(attempt).rejects.toMatchObject({ code: 'P2002' });
  expect(await prisma.user.count({ where: { email } })).toBe(0);
});

test('an error thrown by our own code also rolls back the earlier steps', async () => {
  const email = `rollback.${tag()}@cc88.test`;
  const patientRole = await prisma.role.findUniqueOrThrow({ where: { code: 'PATIENT' } });

  const attempt = prisma.$transaction(async (tx) => {
    await tx.user.create({ data: { roleId: patientRole.id, fullName: 'Half Saved', email } });
    throw new Error('Something went wrong after the first step');
  });

  await expect(attempt).rejects.toThrow('Something went wrong');
  expect(await prisma.user.count({ where: { email } })).toBe(0);
});
