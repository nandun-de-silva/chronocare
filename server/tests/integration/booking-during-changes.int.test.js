// Bookings, reschedules and reassignments at the same moment as an administrator's or doctor's
// change (UC-39 1b.5, UC-42 3a.4a, CC-3 FR-AVL-04, FR-BOOK-08). On real MySQL, because the point
// is what a transaction still sees after it waited for a row lock.
const { prisma, createPatient, createBookingFixture, tag } = require('./helpers');

const { createPendingBooking } = require('../../src/services/booking.service');
const { reschedule } = require('../../src/services/appointment-change.service');
const { reassign } = require('../../src/services/affected-appointments.service');
const { deactivateDoctor } = require('../../src/services/admin-doctors.service');
const { deactivateService } = require('../../src/services/admin-services.service');
const { deactivateClinic } = require('../../src/services/admin-clinics.service');

afterAll(() => prisma.$disconnect());

const WAIT_MS = 800;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const settle = (promise) =>
  promise.then(
    () => 'done',
    (err) => err.code || err.message,
  );
const admin = () => prisma.user.findFirstOrThrow({ where: { role: { code: 'ADMIN' } } });

// Own clinic and service, so deactivating them never touches the shared seed data.
async function fixture() {
  const f = await createBookingFixture();
  const t = tag();
  const clinic = await prisma.clinic.create({
    data: {
      name: `Race Clinic ${t}`,
      address: '1 Test Road',
      city: 'Colombo',
      phoneNumber: '0112345678',
      email: `race.${t}@example.test`,
    },
  });
  const service = await prisma.service.create({
    data: {
      name: `Race Service ${t}`,
      description: 'Race test',
      usualDuration: 15,
      specialisationId: f.service.specialisationId,
    },
  });
  const { doctorId } = f.session;
  await prisma.doctorClinic.create({ data: { doctorId, clinicId: clinic.id } });
  await prisma.doctorService.create({ data: { doctorId, serviceId: service.id } });
  await prisma.session.update({ where: { id: f.session.id }, data: { clinicId: clinic.id } });
  return { ...f, clinic, service, doctorId };
}

const bookingOf = (f, user) =>
  createPendingBooking({
    patientId: user.patient.id,
    userId: user.id,
    timeSlotId: f.slot.id,
    serviceId: f.service.id,
    consultationTypeId: f.consultationType.id,
  });

async function addAppointment(db, f, user) {
  const appointment = await db.appointment.create({
    data: {
      reference: `RACE-${tag()}`,
      patientId: user.patient.id,
      timeSlotId: f.slot.id,
      serviceId: f.service.id,
      consultationTypeId: f.consultationType.id,
      status: 'Confirmed',
      confirmedAt: new Date(),
      serviceNameSnapshot: f.service.name,
      feeSnapshot: '2500.00',
    },
  });
  await db.slotAllocation.create({
    data: { appointmentId: appointment.id, timeSlotId: f.slot.id },
  });
  return appointment;
}

// Runs `work` inside an open transaction, starts `other` before it commits, returns other's result.
async function startBeforeCommit(work, other, after) {
  let result;
  await prisma.$transaction(
    async (tx) => {
      await work(tx);
      result = settle(other());
      await sleep(WAIT_MS);
      if (after) await after(tx);
    },
    { timeout: 10000 },
  );
  return result;
}

describe('a deactivation that starts while a booking is being saved', () => {
  it.each([
    ['doctor', 'Doctor', (f) => f.doctorId, deactivateDoctor],
    ['service', 'Service', (f) => f.service.id, deactivateService],
    ['clinic', 'Clinic', (f) => f.clinic.id, deactivateClinic],
  ])('is refused for a %s', async (_name, table, idOf, deactivate) => {
    const f = await fixture();
    const [user, actor] = await Promise.all([createPatient(), admin()]);

    const result = await startBeforeCommit(
      async (tx) => {
        await tx.$queryRawUnsafe(`SELECT id FROM \`${table}\` WHERE id = ? FOR SHARE`, idOf(f));
        await addAppointment(tx, f, user);
      },
      () => deactivate(idOf(f), { actor: { userId: actor.id }, ip: null }),
    );

    expect(result).toBe('FUTURE_APPOINTMENTS');
  });
});

describe('a slot that is switched off while the other side waits', () => {
  // Plays a schedule change or a block: lock the doctor and the slots, then switch them off.
  const switchOff = (f, other) =>
    startBeforeCommit(
      async (tx) => {
        await tx.$queryRaw`SELECT id FROM \`Doctor\` WHERE id = ${f.doctorId} FOR UPDATE`;
        await tx.$queryRaw`SELECT id FROM \`TimeSlot\` WHERE sessionId = ${f.session.id} FOR UPDATE`;
      },
      other,
      (tx) =>
        tx.timeSlot.updateMany({ where: { sessionId: f.session.id }, data: { isActive: false } }),
    );
  // Plays removing a session, which locks its slots but not the doctor.
  const removeOnly = (f, other) =>
    startBeforeCommit(
      (tx) =>
        tx.$queryRaw`SELECT id FROM \`TimeSlot\` WHERE sessionId = ${f.session.id} FOR UPDATE`,
      other,
      (tx) =>
        tx.timeSlot.updateMany({ where: { sessionId: f.session.id }, data: { isActive: false } }),
    );
  const allocations = (f) => prisma.slotAllocation.count({ where: { timeSlotId: f.slot.id } });

  it.each([
    ['changed or blocked', switchOff],
    ['removed', removeOnly],
  ])('cannot be booked (%s)', async (_name, change) => {
    const f = await fixture();
    const user = await createPatient();

    const result = await change(f, () => bookingOf(f, user));

    expect(result).not.toBe('done');
    expect(await allocations(f)).toBe(0);
  });

  it.each([
    ['changed or blocked', switchOff],
    ['removed', removeOnly],
  ])('cannot be the target of a reschedule (%s)', async (_name, change) => {
    const f = await fixture();
    const user = await createPatient();
    const at = new Date(f.slot.startsAt.getTime() + 24 * 60 * 60 * 1000);
    const session = await prisma.session.create({
      data: {
        doctorId: f.doctorId,
        clinicId: f.clinic.id,
        startsAt: at,
        endsAt: new Date(at.getTime() + 15 * 60 * 1000),
        slotLength: 15,
        timeSlots: { create: { startsAt: at, endsAt: new Date(at.getTime() + 15 * 60 * 1000) } },
      },
      include: { timeSlots: true },
    });
    const appointment = await addAppointment(prisma, f, user);
    const target = { ...f, session, slot: session.timeSlots[0] };

    const result = await change(target, () =>
      reschedule({
        actor: { userId: user.id, role: 'PATIENT', patientId: user.patient.id, clinicIds: [] },
        ip: null,
        appointmentId: appointment.id,
        newTimeSlotId: target.slot.id,
      }),
    );

    expect(result).not.toBe('done');
    expect(await allocations(target)).toBe(0);
    expect(await allocations(f)).toBe(1);
  });
});

describe('a reassignment', () => {
  // Two doctors with the same specialisation and a free slot at the same time.
  async function pair() {
    const from = await fixture();
    const to = await fixture();
    const { specialisationId } = await prisma.doctor.findUniqueOrThrow({
      where: { id: from.doctorId },
    });
    await prisma.doctor.update({ where: { id: to.doctorId }, data: { specialisationId } });
    const times = { startsAt: from.slot.startsAt, endsAt: from.slot.endsAt };
    await prisma.session.update({ where: { id: to.session.id }, data: times });
    await prisma.timeSlot.update({ where: { id: to.slot.id }, data: times });
    const user = await createPatient();
    const appointment = await addAppointment(prisma, from, user);
    const actor = { userId: (await admin()).id };
    const run = () =>
      reassign(
        appointment.id,
        { doctorId: to.doctorId, expectedStatus: 'Confirmed' },
        { actor, ip: null },
      );
    return { from, to, run };
  }
  const targetOf = async ({ to }) =>
    prisma.slotAllocation.count({ where: { timeSlotId: to.slot.id } });

  it('moves the appointment when nothing else happens', async () => {
    const p = await pair();

    expect(await settle(p.run())).toBe('done');
    expect(await targetOf(p)).toBe(1);
  });

  it.each([
    ['doctor', 'Doctor', (f) => f.doctorId],
    ['clinic', 'Clinic', (f) => f.clinic.id],
  ])('is refused when the new %s is deactivated at that moment', async (_n, table, idOf) => {
    const p = await pair();
    const id = idOf(p.to);

    const result = await startBeforeCommit(
      (tx) => tx.$queryRawUnsafe(`SELECT id FROM \`${table}\` WHERE id = ? FOR UPDATE`, id),
      p.run,
      (tx) => tx.$executeRawUnsafe(`UPDATE \`${table}\` SET isActive = false WHERE id = ?`, id),
    );

    expect(result).toBe('NO_FREE_SLOT');
    expect(await targetOf(p)).toBe(0);
  });

  it('CC-115 says that the clinic is closed when that is the reason', async () => {
    const p = await pair();
    const { id } = p.to.clinic;
    let message;
    const run = () =>
      p.run().catch((err) => {
        message = err.message;
        throw err;
      });

    const result = await startBeforeCommit(
      (tx) => tx.$queryRaw`SELECT id FROM \`Clinic\` WHERE id = ${id} FOR UPDATE`,
      run,
      (tx) => tx.clinic.update({ where: { id }, data: { isActive: false } }),
    );

    expect(result).toBe('NO_FREE_SLOT');
    expect(message).toContain('clinic is no longer active');
    expect(await targetOf(p)).toBe(0);
  });

  it('is refused when the new slot is switched off at that moment', async () => {
    const p = await pair();

    const result = await startBeforeCommit(
      (tx) =>
        tx.$queryRaw`SELECT id FROM \`TimeSlot\` WHERE sessionId = ${p.to.session.id} FOR UPDATE`,
      p.run,
      (tx) =>
        tx.timeSlot.updateMany({
          where: { sessionId: p.to.session.id },
          data: { isActive: false },
        }),
    );

    expect(result).toBe('NO_FREE_SLOT');
    expect(await targetOf(p)).toBe(0);
  });
  it('is refused, and nothing moves, when the service of the appointment is switched off', async () => {
    const p = await pair();
    const { specialisationId } = p.from.service;

    const service = await prisma.service.create({
      data: {
        name: `Switched off ${Date.now()}`,
        description: 'Reassign test',
        usualDuration: 15,
        specialisationId,
      },
    });

    for (const doctorId of [p.from.doctorId, p.to.doctorId]) {
      await prisma.doctorService.create({ data: { doctorId, serviceId: service.id } });
    }

    await prisma.appointment.updateMany({
      where: { timeSlotId: p.from.slot.id },
      data: { serviceId: service.id },
    });

    await prisma.service.update({
      where: { id: service.id },
      data: { isActive: false },
    });

    await expect(p.run()).rejects.toMatchObject({
      code: 'NO_FREE_SLOT',
      message: expect.stringContaining('service of this appointment is switched off'),
    });
    expect(await targetOf(p)).toBe(0);
    expect(await prisma.slotAllocation.count({ where: { timeSlotId: p.from.slot.id } })).toBe(1);

    const appointment = await prisma.appointment.findFirstOrThrow({
      where: { timeSlotId: p.from.slot.id },
    });
    expect(appointment.status).toBe('Confirmed');
  });
});
