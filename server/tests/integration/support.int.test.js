// Support requests against real MySQL (CC-44, CC-88): the queries, the reference,
// the audit row, staff routing and ownership.
const { prisma, createPatient, createBookingFixture } = require('./helpers');

const { createPendingBooking } = require('../../src/services/booking.service');
const support = require('../../src/services/support.service');

afterAll(() => prisma.$disconnect());

const actorOf = (user) => ({ userId: user.id, patientId: user.patient.id });
const context = (user) => ({ actor: actorOf(user), ip: '127.0.0.1' });
const REQUEST = { type: 'INQUIRY', subject: 'Parking', description: 'Is there parking?' };

async function bookFor(user) {
  const fixture = await createBookingFixture();
  const appointment = await createPendingBooking({
    patientId: user.patient.id,
    userId: user.id,
    timeSlotId: fixture.slot.id,
    serviceId: fixture.service.id,
    consultationTypeId: fixture.consultationType.id,
    reason: 'Support integration test.',
  });
  return { fixture, appointment };
}

test('a request is saved as Open with a reference and its audit row', async () => {
  const patient = await createPatient();

  const created = await support.createRequest(REQUEST, context(patient));

  expect(created.status).toBe('OPEN');
  expect(created.reference).toMatch(/^SR-\d{4}-\d{5,}$/);
  expect(
    await prisma.auditLog.count({
      where: {
        action: 'SUPPORT_REQUEST_CREATED',
        recordType: 'SupportRequest',
        recordId: String(created.id),
        userId: patient.id,
      },
    }),
  ).toBe(1);

  const list = await support.listRequests(actorOf(patient));
  expect(list.map((row) => row.id)).toContain(created.id);
});

test('a linked appointment sets the clinic and appears in the detail', async () => {
  const patient = await createPatient();
  const { fixture, appointment } = await bookFor(patient);

  const options = await support.listAppointmentOptions(actorOf(patient));
  expect(options.map((row) => row.id)).toEqual([appointment.id]);

  const created = await support.createRequest(
    { ...REQUEST, type: 'APPOINTMENT_REQUEST', appointmentId: appointment.id },
    context(patient),
  );
  const detail = await support.getRequest(created.id, actorOf(patient));

  expect(detail.clinic).toBe(fixture.clinic.name);
  expect(detail.appointment.reference).toBe(appointment.reference);
});

test("another patient's appointment and request are refused", async () => {
  const [owner, other] = await Promise.all([createPatient(), createPatient()]);
  const { appointment } = await bookFor(owner);
  const created = await support.createRequest(REQUEST, context(owner));

  await expect(
    support.createRequest({ ...REQUEST, appointmentId: appointment.id }, context(other)),
  ).rejects.toMatchObject({ status: 404, code: 'APPOINTMENT_NOT_FOUND' });

  await expect(support.getRequest(created.id, actorOf(other))).rejects.toMatchObject({
    status: 404,
  });
  expect(await support.listRequests(actorOf(other))).toEqual([]);
});

test('a request with no clinic notifies the active administrators', async () => {
  const patient = await createPatient();
  const admins = await prisma.user.count({ where: { isActive: true, role: { code: 'ADMIN' } } });

  const created = await support.createRequest(REQUEST, context(patient));

  expect(
    await prisma.notification.count({
      where: { title: 'New support request', message: { contains: created.reference } },
    }),
  ).toBe(admins);
});
