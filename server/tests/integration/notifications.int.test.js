// CC-53 on real MySQL: notifications are saved with the change, emails go out after the
// commit, a failed email never undoes the change, and a reminder is made only once.
// The mail server is the fake from background-emails.js.
const { prisma, createPatient, createBookingFixture } = require('./helpers');

const { sendMail } = require('../../src/lib/mailer');
const { createPendingBooking, confirmBooking } = require('../../src/services/booking.service');
const notifications = require('../../src/services/notification.service');

afterAll(() => prisma.$disconnect());

async function confirmedAppointment() {
  const fixture = await createBookingFixture();
  const patient = await createPatient();
  const hold = await createPendingBooking({
    patientId: patient.patient.id,
    userId: patient.id,
    timeSlotId: fixture.slot.id,
    serviceId: fixture.service.id,
    consultationTypeId: fixture.consultationType.id,
    reason: 'Private reason that must never be emailed',
  });
  await confirmBooking({
    appointmentId: hold.id,
    patientId: patient.patient.id,
    userId: patient.id,
  });
  const doctor = await prisma.doctor.findUniqueOrThrow({
    where: { id: fixture.session.doctorId },
    select: { userId: true },
  });
  return { fixture, patient, appointmentId: hold.id, doctorUserId: doctor.userId };
}

// The confirmation starts sending in the background (deliverSoon). A row it has claimed is
// still PENDING until its send finishes, so wait for that before checking the result.
async function waitForEmails(appointmentId) {
  for (let i = 0; i < 50; i += 1) {
    const pending = await prisma.notification.count({
      where: { appointmentId, channel: 'EMAIL', status: 'PENDING' },
    });
    if (pending === 0) return;
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  throw new Error('Emails were still PENDING after 2.5 seconds.');
}

const rowsFor = (appointmentId) =>
  prisma.notification.findMany({ where: { appointmentId }, orderBy: { id: 'asc' } });

test('a booking shows in-app for the patient and doctor, and each email is sent once', async () => {
  const { fixture, patient, appointmentId, doctorUserId } = await confirmedAppointment();

  // deliverSoon() is already running in the background; a second run must not resend.
  await notifications.sendQueuedEmails();
  await notifications.sendQueuedEmails();
  await waitForEmails(appointmentId);

  const rows = await rowsFor(appointmentId);
  const inApp = rows.filter((r) => r.channel === 'IN_APP');
  expect(inApp.map((r) => r.userId).sort()).toEqual([patient.id, doctorUserId].sort());

  const email = rows.filter((r) => r.channel === 'EMAIL');
  expect(email).toHaveLength(2);
  for (const r of email) expect(r.status).toBe('SENT');

  const toPatient = sendMail.mock.calls.filter(([m]) => m.to === patient.email);
  expect(toPatient).toHaveLength(1);
  expect(toPatient[0][0].text).not.toContain('Private reason');
  // No medical details: not the reason for visit, not the service (FR-NOT-12).
  expect(toPatient[0][0].text).not.toContain(fixture.service.name);
});

test('a failed email is recorded as FAILED and the booking stays confirmed', async () => {
  sendMail.mockRejectedValue(Object.assign(new Error('down'), { code: 'ECONNREFUSED' }));
  const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
  try {
    const { appointmentId } = await confirmedAppointment();
    await notifications.sendQueuedEmails();
    await waitForEmails(appointmentId);

    const email = (await rowsFor(appointmentId)).filter((r) => r.channel === 'EMAIL');
    expect(email.map((r) => r.status)).toEqual(['FAILED', 'FAILED']);
    const appointment = await prisma.appointment.findUniqueOrThrow({
      where: { id: appointmentId },
    });
    expect(appointment.status).toBe('Confirmed');
  } finally {
    sendMail.mockReset();
    sendMail.mockImplementation(async () => {});
    spy.mockRestore();
  }
});

test('the 24-hour reminder is made once, even when two runs overlap', async () => {
  const { fixture, appointmentId } = await confirmedAppointment();
  // 20 hours before the appointment: inside the reminder window.
  const now = new Date(fixture.slot.startsAt.getTime() - 20 * 60 * 60 * 1000);

  await Promise.all([notifications.queueReminders(now), notifications.queueReminders(now)]);
  await notifications.queueReminders(now);

  const reminders = (await rowsFor(appointmentId)).filter((r) => r.type === 'APPOINTMENT_REMINDER');
  expect(reminders.map((r) => r.channel).sort()).toEqual(['EMAIL', 'IN_APP']);
  expect(reminders[0].message).not.toContain('Private reason');
});

test('no reminder for a cancelled appointment or a patient who turned reminders off', async () => {
  const cancelled = await confirmedAppointment();
  await prisma.appointment.update({
    where: { id: cancelled.appointmentId },
    data: { status: 'Cancelled' },
  });
  const optedOut = await confirmedAppointment();
  await prisma.user.update({
    where: { id: optedOut.patient.id },
    data: { remindersEnabled: false },
  });

  for (const { fixture, appointmentId } of [cancelled, optedOut]) {
    await notifications.queueReminders(
      new Date(fixture.slot.startsAt.getTime() - 20 * 60 * 60 * 1000),
    );
    const reminders = (await rowsFor(appointmentId)).filter(
      (r) => r.type === 'APPOINTMENT_REMINDER',
    );
    expect(reminders).toHaveLength(0);
  }
});

test('notification rows roll back with the change they belong to', async () => {
  const patient = await createPatient();
  await expect(
    prisma.$transaction(async (tx) => {
      await notifications.notify(tx, {
        user: patient,
        type: 'SYSTEM',
        title: 'Rolled back',
        message: 'This change failed.',
      });
      throw new Error('the change failed');
    }),
  ).rejects.toThrow('the change failed');

  expect(await prisma.notification.count({ where: { userId: patient.id } })).toBe(0);
});
