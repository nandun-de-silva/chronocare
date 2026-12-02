// CC-107 on real MySQL: a doctor's own sessions, weekly patterns and blocked times
// (CC-3 FR-AVL-01 to 07, with the rules of CC-6 FR-ADM-16 and FR-ADM-17).
const request = require('supertest');

const { prisma, createBookingFixture, createPatient } = require('./helpers');

const app = require('../../src/app');
const { createSession } = require('../../src/lib/session');
const { removeSession } = require('../../src/services/admin-schedules.service');

afterAll(() => prisma.$disconnect());

const DAY = 24 * 60 * 60 * 1000;
const COLOMBO = 5.5 * 60 * 60 * 1000;
const dateIn = (days) => new Date(Date.now() + days * DAY + COLOMBO).toISOString().slice(0, 10);
const weekdayOf = (date) => new Date(`${date}T00:00:00Z`).getUTCDay();

async function cookieFor(userId) {
  const token = await createSession(prisma, { userId, ip: '127.0.0.1', userAgent: 'CC-107 test' });
  return `cc_session=${token}`;
}

const send = (method, path, cookie, body) => {
  const req = request(app)
    [method](`/api${path}`)
    .set('X-ChronoCare-Request', '1')
    .set('Cookie', cookie);
  return body ? req.send(body) : req;
};

// A new doctor without sessions, and the next day (from `days` on) the clinic is open at 10:00.
async function newDoctor() {
  const f = await createBookingFixture();
  await prisma.timeSlot.deleteMany({ where: { sessionId: f.session.id } });
  await prisma.session.delete({ where: { id: f.session.id } });
  const doctor = await prisma.doctor.findUniqueOrThrow({ where: { id: f.session.doctorId } });
  const hours = await prisma.clinicOpeningHour.findMany({ where: { clinicId: f.clinic.id } });
  const openDay = (days) => {
    for (let n = days; n < days + 7; n += 1) {
      const h = hours.find((x) => x.weekday === weekdayOf(dateIn(n)));
      if (h && !h.isClosed && h.opensAt <= '10:00' && h.closesAt >= '11:00') return dateIn(n);
    }
    throw new Error('The test clinic is never open at 10:00');
  };
  const cookie = await cookieFor(doctor.userId);
  const session = (date, extra = {}) => ({
    clinicId: f.clinic.id,
    date,
    startsAt: '10:00',
    endsAt: '11:00',
    slotLength: 15,
    ...extra,
  });
  const post = (what, body) => send('post', `/doctors/me/${what}`, cookie, body);
  const schedule = async (date) =>
    (await send('get', `/doctors/me/schedule?from=${date}&to=${date}`, cookie)).body.data;
  const block = (date, extra = {}) => ({
    clinicId: null,
    date,
    startsAt: '10:00',
    endsAt: '10:30',
    reason: 'Leave',
    ...extra,
  });
  return { ...f, doctor, cookie, openDay, session, post, schedule, block };
}

async function book(d, slot, status = 'Confirmed') {
  const patient = await createPatient();
  const appointment = await prisma.appointment.create({
    data: {
      reference: `CC107-${slot.id}-${patient.id}`,
      patientId: patient.patient.id,
      timeSlotId: slot.id,
      serviceId: d.service.id,
      consultationTypeId: d.consultationType.id,
      status,
      confirmedAt: new Date(),
      serviceNameSnapshot: d.service.name,
      feeSnapshot: '2500.00',
    },
  });
  await prisma.slotAllocation.create({
    data: { appointmentId: appointment.id, timeSlotId: slot.id },
  });
  return { appointment, patient };
}

const slotsOf = (doctorId) =>
  prisma.timeSlot.findMany({ where: { session: { doctorId } }, orderBy: { startsAt: 'asc' } });
const states = (view) => view.sessions[0].slots.map((s) => s.state);

describe('sessions', () => {
  it('TC-AVL-01 saves one of several identical sessions sent at once, and audits it', async () => {
    const d = await newDoctor();
    const body = d.session(d.openDay(3));

    const results = await Promise.all(Array.from({ length: 6 }, () => d.post('sessions', body)));

    expect(results.map((r) => r.status).sort()).toEqual([201, 409, 409, 409, 409, 409]);
    expect(await prisma.session.count({ where: { doctorId: d.doctor.id } })).toBe(1);
    const audits = await prisma.auditLog.findMany({ where: { userId: d.doctor.userId } });
    expect(audits).toMatchObject([{ action: 'SESSION_CREATED', recordType: 'Session' }]);
  });

  it('TC-AVL-01 refuses a session in the past', async () => {
    const d = await newDoctor();

    expect((await d.post('sessions', d.session(d.openDay(-8)))).status).toBe(400);
    expect(await prisma.session.count({ where: { doctorId: d.doctor.id } })).toBe(0);
  });

  it('TC-AVL-01 refuses a clinic the doctor is not linked to', async () => {
    const d = await newDoctor();
    const other = await prisma.clinic.findFirstOrThrow({
      where: { isActive: true, id: { not: d.clinic.id } },
    });

    const res = await d.post('sessions', d.session(d.openDay(3), { clinicId: other.id }));

    expect(res.status).toBe(400);
  });

  it('TC-AVL-03 a new session inside a blocked time has blocked slots', async () => {
    const d = await newDoctor();
    const date = d.openDay(3);
    expect((await d.post('availability-blocks', d.block(date))).status).toBe(201);

    expect((await d.post('sessions', d.session(date))).status).toBe(201);

    expect(states(await d.schedule(date))).toEqual(['blocked', 'blocked', 'free', 'free']);
  });

  it('TC-AVL-05 new free slots are offered to visitors straight away', async () => {
    const d = await newDoctor();
    const date = d.openDay(3);
    const path = `/api/doctors/${d.doctor.id}/availability?from=${date}&to=${date}`;
    const before = JSON.stringify((await request(app).get(path)).body);

    await d.post('sessions', d.session(date));

    const res = await request(app).get(path);
    const slots = await slotsOf(d.doctor.id);
    expect(res.status).toBe(200);
    expect(before).not.toContain(slots[0].startsAt.toISOString());
    expect(JSON.stringify(res.body)).toContain(slots[0].startsAt.toISOString());
  });
});

describe('weekly patterns', () => {
  const pattern = (d, from, until) => ({
    clinicId: d.clinic.id,
    weekday: weekdayOf(from),
    startsAt: '10:00',
    endsAt: '11:00',
    slotLength: 30,
    validFrom: from,
    validUntil: until,
  });
  const plus = (date, days) =>
    new Date(new Date(`${date}T00:00:00Z`).getTime() + days * DAY).toISOString().slice(0, 10);

  it('TC-AVL-02 makes one session a week and keeps blocked times blocked', async () => {
    const d = await newDoctor();
    const first = d.openDay(3);
    const second = plus(first, 7);
    await d.post('availability-blocks', d.block(second));

    const res = await d.post('schedule-templates', pattern(d, first, plus(first, 14)));

    expect(res.status).toBe(201);
    expect(res.body.data.generatedSessionCount).toBe(3);
    expect(states(await d.schedule(first))).toEqual(['free', 'free']);
    expect(states(await d.schedule(second))).toEqual(['blocked', 'free']);
  });

  it('TC-AVL-02 saves only one of three identical patterns sent at once', async () => {
    const d = await newDoctor();
    const first = d.openDay(3);
    const body = pattern(d, first, plus(first, 7));

    const results = await Promise.all([1, 2, 3].map(() => d.post('schedule-templates', body)));

    expect(results.map((r) => r.status).sort()).toEqual([201, 409, 409]);
    expect(await prisma.session.count({ where: { doctorId: d.doctor.id } })).toBe(2);
  });

  it('TC-AVL-02 refuses a pattern that starts in the past and saves nothing', async () => {
    const d = await newDoctor();
    const past = d.openDay(-8);

    expect((await d.post('schedule-templates', pattern(d, past, plus(past, 21)))).status).toBe(400);
    expect(await prisma.session.count({ where: { doctorId: d.doctor.id } })).toBe(0);
  });
});

describe('blocked times', () => {
  it('TC-AVL-03 and TC-AVL-06 blocks free slots and marks booked, free and blocked', async () => {
    const d = await newDoctor();
    const date = d.openDay(3);
    await d.post('sessions', d.session(date));
    const slots = await slotsOf(d.doctor.id);
    await book(d, slots[3]);

    expect((await d.post('availability-blocks', d.block(date))).status).toBe(201);

    const view = await d.schedule(date);
    expect(states(view)).toEqual(['blocked', 'blocked', 'free', 'booked']);
    expect(view.blocks).toMatchObject([{ clinic: null, startTime: '10:00', reason: 'Leave' }]);
  });

  it('TC-AVL-04 refuses to block a booked slot, lists it and changes nothing', async () => {
    const d = await newDoctor();
    const date = d.openDay(3);
    await d.post('sessions', d.session(date));
    const { appointment } = await book(d, (await slotsOf(d.doctor.id))[0]);

    const res = await d.post('availability-blocks', d.block(date));

    expect(res.status).toBe(409);
    expect(res.body.error.message).toMatch(/Contact the clinic/);
    expect(res.body.error.details.affectedAppointments).toMatchObject([
      { appointment: { id: appointment.id } },
    ]);
    expect(await prisma.availabilityBlock.count({ where: { doctorId: d.doctor.id } })).toBe(0);
    expect(states(await d.schedule(date))).toEqual(['booked', 'free', 'free', 'free']);
  });

  it('TC-AVL-04 waits for a booking that is being saved, then refuses the block', async () => {
    const d = await newDoctor();
    const date = d.openDay(3);
    await d.post('sessions', d.session(date));
    const [slot] = await slotsOf(d.doctor.id);
    const patient = await createPatient();
    let blocking;

    await prisma.$transaction(
      async (tx) => {
        const appointment = await tx.appointment.create({
          data: {
            reference: `CC107-W-${slot.id}`,
            patientId: patient.patient.id,
            timeSlotId: slot.id,
            serviceId: d.service.id,
            consultationTypeId: d.consultationType.id,
            status: 'Confirmed',
            confirmedAt: new Date(),
            serviceNameSnapshot: d.service.name,
            feeSnapshot: '2500.00',
          },
        });
        await tx.slotAllocation.create({
          data: { appointmentId: appointment.id, timeSlotId: slot.id },
        });
        blocking = d.post('availability-blocks', d.block(date)).then((r) => r);
        await new Promise((resolve) => {
          setTimeout(resolve, 1000);
        });
      },
      { timeout: 10000 },
    );

    expect((await blocking).status).toBe(409);
    expect(await prisma.availabilityBlock.count({ where: { doctorId: d.doctor.id } })).toBe(0);
  });
});

describe('changing or removing a session while a booking is being saved', () => {
  // The change starts while the booking's transaction is still open, and must wait for it.
  async function duringBooking(d, slot, change) {
    const patient = await createPatient();
    let answer;
    await prisma.$transaction(
      async (tx) => {
        const appointment = await tx.appointment.create({
          data: {
            reference: `CC107-D-${slot.id}`,
            patientId: patient.patient.id,
            timeSlotId: slot.id,
            serviceId: d.service.id,
            consultationTypeId: d.consultationType.id,
            status: 'Confirmed',
            confirmedAt: new Date(),
            serviceNameSnapshot: d.service.name,
            feeSnapshot: '2500.00',
          },
        });
        await tx.slotAllocation.create({
          data: { appointmentId: appointment.id, timeSlotId: slot.id },
        });
        answer = change().then(
          (r) => r.status ?? 'changed',
          (err) => err.status,
        );
        await new Promise((resolve) => {
          setTimeout(resolve, 1000);
        });
      },
      { timeout: 10000 },
    );
    return answer;
  }

  it('TC-AVL-04 refuses a change that would remove the slot being booked', async () => {
    const d = await newDoctor();
    const date = d.openDay(3);
    const id = (await d.post('sessions', d.session(date))).body.data.id;
    const [slot] = await slotsOf(d.doctor.id);
    const body = {
      clinicId: d.clinic.id,
      date,
      startTime: '10:30',
      endTime: '11:00',
      slotLength: 15,
    };

    const status = await duringBooking(d, slot, () =>
      send('patch', `/doctors/me/sessions/${id}`, d.cookie, body),
    );

    expect(status).toBe(409);
    expect((await slotsOf(d.doctor.id))[0].isActive).toBe(true);
  });

  it('TC-ADM-19 refuses to remove a session with a slot being booked', async () => {
    const d = await newDoctor();
    const id = (await d.post('sessions', d.session(d.openDay(3)))).body.data.id;
    const [slot] = await slotsOf(d.doctor.id);
    const actor = { userId: d.doctor.userId };

    const status = await duringBooking(d, slot, () => removeSession(id, { actor, ip: null }));

    expect(status).toBe(409);
  });

  it('TC-ADM-17 two sessions changed at once cannot end up overlapping', async () => {
    const d = await newDoctor();
    const date = d.openDay(3);
    const other = d.openDay(10);
    const a = (await d.post('sessions', d.session(date))).body.data.id;
    const b = (await d.post('sessions', d.session(other))).body.data.id;
    const target = d.openDay(17);
    const body = {
      clinicId: d.clinic.id,
      date: target,
      startTime: '10:00',
      endTime: '11:00',
      slotLength: 15,
    };

    const results = await Promise.all(
      [a, b].map((id) => send('patch', `/doctors/me/sessions/${id}`, d.cookie, body)),
    );

    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
  });
});

describe('who can see and change it', () => {
  it("TC-AVL-07 shows only the doctor's own calendar, with no patient details", async () => {
    const d = await newDoctor();
    const other = await newDoctor();
    const date = d.openDay(3);
    await d.post('sessions', d.session(date));
    const { patient, appointment } = await book(d, (await slotsOf(d.doctor.id))[0]);

    const mine = JSON.stringify(await d.schedule(date));
    const res = await send(
      'get',
      `/doctors/me/schedule?from=${date}&to=${date}&doctorId=${d.doctor.id}`,
      other.cookie,
    );

    expect(mine).not.toContain(patient.fullName);
    expect(mine).not.toContain(appointment.reference);
    expect(res.body.data.sessions).toEqual([]);
    expect(res.body.data.doctor.id).toBe(other.doctor.id);
  });

  it.each(['RECEPTIONIST', 'ADMIN', 'PATIENT'])('TC-AVL-07 refuses a %s', async (code) => {
    const d = await newDoctor();
    const user = await createPatient();
    const role = await prisma.role.findUniqueOrThrow({ where: { code } });
    await prisma.user.update({ where: { id: user.id }, data: { roleId: role.id } });
    const cookie = await cookieFor(user.id);
    const date = d.openDay(3);

    const results = await Promise.all([
      send('get', '/doctors/me/schedule', cookie),
      send('post', '/doctors/me/sessions', cookie, d.session(date)),
      send('post', '/doctors/me/availability-blocks', cookie, d.block(date)),
    ]);

    expect(results.map((r) => r.status)).toEqual([403, 403, 403]);
  });
});
