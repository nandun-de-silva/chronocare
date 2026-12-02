// CC-62 on real MySQL: a doctor completes their own appointments and changes their own
// sessions, and can do neither for another doctor (FR-DOC-04, FR-STAT-05, FR-AVL-01, FR-AVL-04).
const request = require('supertest');

const { prisma, createPatient, createBookingFixture, tag } = require('./helpers');

const app = require('../../src/app');
const { createSession } = require('../../src/lib/session');

afterAll(() => prisma.$disconnect());

const HOUR = 60 * 60 * 1000;

async function cookieFor(userId) {
  const token = await createSession(prisma, { userId, ip: '127.0.0.1', userAgent: 'CC-62 test' });
  return `cc_session=${token}`;
}

const call = (method, path, cookie, body = {}) =>
  request(app)
    [method](`/api${path}`)
    .set('X-ChronoCare-Request', '1')
    .set('Cookie', cookie)
    .send(body);

async function doctorWithSession({ startsInHours = 24, booked = true, status = 'Confirmed' } = {}) {
  const f = await createBookingFixture();
  const doctor = await prisma.doctor.findUniqueOrThrow({ where: { id: f.session.doctorId } });
  const startsAt = new Date(Date.now() + startsInHours * HOUR);
  startsAt.setUTCSeconds(0, 0);
  const times = { startsAt, endsAt: new Date(startsAt.getTime() + HOUR / 4) };
  await prisma.session.update({ where: { id: f.session.id }, data: times });
  await prisma.timeSlot.update({ where: { id: f.slot.id }, data: times });

  let appointment = null;
  if (booked) {
    const patient = await createPatient();
    appointment = await prisma.appointment.create({
      data: {
        reference: `CC62-${tag()}`,
        patientId: patient.patient.id,
        timeSlotId: f.slot.id,
        serviceId: f.service.id,
        consultationTypeId: f.consultationType.id,
        status,
        confirmedAt: new Date(),
        serviceNameSnapshot: f.service.name,
        feeSnapshot: '2500.00',
      },
    });
    await prisma.slotAllocation.create({
      data: { appointmentId: appointment.id, timeSlotId: f.slot.id },
    });
  }
  return { ...f, doctor, appointment, cookie: await cookieFor(doctor.userId) };
}

const statusOf = async (id) =>
  (await prisma.appointment.findUniqueOrThrow({ where: { id } })).status;

describe('POST /api/appointments/:appointmentId/complete', () => {
  const complete = (d, cookie = d.cookie) =>
    call('post', `/appointments/${d.appointment.id}/complete`, cookie);

  it('completes it once, even when sent twice at the same moment, with history and audit', async () => {
    const d = await doctorWithSession({ startsInHours: -1 });

    const results = await Promise.all([complete(d), complete(d)]);

    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(await statusOf(d.appointment.id)).toBe('Completed');
    const history = await prisma.appointmentStatusHistory.findMany({
      where: { appointmentId: d.appointment.id },
    });
    expect(history).toMatchObject([
      { previousStatus: 'Confirmed', newStatus: 'Completed', changedByUserId: d.doctor.userId },
    ]);
    const audits = await prisma.auditLog.findMany({
      where: { recordType: 'Appointment', recordId: String(d.appointment.id) },
    });
    expect(audits).toMatchObject([
      { action: 'APPOINTMENT_COMPLETED_BY_DOCTOR', userId: d.doctor.userId },
    ]);
  });

  it("refuses another doctor's appointment as not found and changes nothing", async () => {
    const d = await doctorWithSession({ startsInHours: -1 });
    const other = await doctorWithSession();

    expect((await complete(d, other.cookie)).status).toBe(404);
    expect(await statusOf(d.appointment.id)).toBe('Confirmed');
  });

  it('refuses an appointment that has not started', async () => {
    const d = await doctorWithSession();

    const res = await complete(d);

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('APPOINTMENT_NOT_STARTED');
  });

  it.each(['Cancelled', 'Completed', 'Pending'])('refuses a %s appointment', async (status) => {
    const d = await doctorWithSession({ startsInHours: -1, status });

    expect((await complete(d)).status).toBe(409);
    expect(await statusOf(d.appointment.id)).toBe(status);
  });

  it('refuses a patient', async () => {
    const d = await doctorWithSession({ startsInHours: -1 });
    const patient = await createPatient();

    expect((await complete(d, await cookieFor(patient.id))).status).toBe(403);
  });
});

// Five days ahead, or six if that is a Sunday: the seeded clinics are closed on Sundays.
function openDate(from = Date.now()) {
  const date = new Date(from + 5 * 24 * HOUR);
  if (date.getUTCDay() === 0) date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
}

describe('PATCH /api/doctors/me/sessions/:id', () => {
  const body = (d) => ({
    clinicId: d.clinic.id,
    date: openDate(),
    startTime: '10:00',
    endTime: '11:00',
    slotLength: 15,
  });
  const update = (id, d) => call('patch', `/doctors/me/sessions/${id}`, d.cookie, body(d));

  it("answers the same for another doctor's future or started session as for a missing one", async () => {
    const me = await doctorWithSession({ booked: false });
    const future = await doctorWithSession({ booked: false });
    const started = await doctorWithSession({ startsInHours: -1, booked: false });

    const results = await Promise.all(
      [future.session.id, started.session.id, 99999999].map((id) => update(id, me)),
    );

    for (const res of results) {
      expect(res.status).toBe(404);
      expect(res.body).toEqual(results[2].body);
    }
  });

  it('still tells a doctor when their own session has started', async () => {
    const me = await doctorWithSession({ startsInHours: -1, booked: false });

    const res = await update(me.session.id, me);

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('SESSION_STARTED');
  });

  it('keeps a booked slot, lists it and tells the doctor to contact the clinic', async () => {
    const me = await doctorWithSession();

    const res = await update(me.session.id, me);

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('BOOKED_SLOTS_AFFECTED');
    expect(res.body.error.message).toMatch(/contact the clinic/);
    expect(res.body.error.message).not.toMatch(/Reassign or cancel/);
    expect(res.body.error.details.affectedAppointments).toHaveLength(1);
    const slot = await prisma.timeSlot.findUniqueOrThrow({ where: { id: me.slot.id } });
    expect(slot.isActive).toBe(true);
  });
});
