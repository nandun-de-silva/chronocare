// Reschedule and cancel (CC-48; CC-3 FR-RSC-01 to 07). The database is a fake: these tests
// check the rules and what is written. The real-MySQL races (two reschedules to one slot,
// a taken slot leaves the original unchanged) are in
// tests/integration/appointment-change.int.test.js.
const request = require('supertest');
const jwt = require('jsonwebtoken');

jest.mock('../src/lib/prisma', () => {
  const tx = {
    $queryRaw: jest.fn(),
    appointment: { findFirst: jest.fn(), update: jest.fn() },
    timeSlot: { findUnique: jest.fn() },
    doctorService: { findUnique: jest.fn() },
    doctorConsultationType: { findUnique: jest.fn() },
    consultationType: { findUnique: jest.fn() },
    availabilityBlock: { findFirst: jest.fn() },
    slotAllocation: {
      findUnique: jest.fn(),
      updateMany: jest.fn(),
      create: jest.fn(),
      deleteMany: jest.fn(),
    },
    appointmentStatusHistory: { create: jest.fn() },
    auditLog: { create: jest.fn() },
    notification: { create: jest.fn() },
  };
  return {
    userSession: { findUnique: jest.fn(), update: jest.fn() },
    auditLog: { create: jest.fn() },
    appointment: { findFirst: jest.fn() },
    $transaction: jest.fn((work) => work(tx)),
    tx,
  };
});

const app = require('../src/app');
const prisma = require('../src/lib/prisma');
const notifications = require('../src/services/notification.service');

const USER_ID = 30;
const PATIENT_ID = 12;
const cookie = `cc_session=${jwt.sign({ sid: 's', sub: String(USER_ID) }, process.env.JWT_SECRET, { algorithm: 'HS256', issuer: 'chronocare-api', audience: 'chronocare-web', expiresIn: 3600 })}`;

function loggedInAs(role) {
  prisma.userSession.findUnique.mockResolvedValue({
    id: 99,
    userId: USER_ID,
    lastActivityAt: new Date(),
    expiresAt: new Date(Date.now() + 3600000),
    revokedAt: null,
    user: {
      id: USER_ID,
      fullName: 'Kasun Silva',
      email: 'kasun@example.com',
      isActive: true,
      emailVerifiedAt: new Date(),
      role: { code: role },
      patient: role === 'PATIENT' ? { id: PATIENT_ID } : null,
      doctor: role === 'DOCTOR' ? { id: 4 } : null,
      receptionistClinics: role === 'RECEPTIONIST' ? [{ clinicId: 1 }] : [],
    },
  });
}

const HOUR = 60 * 60 * 1000;
const inHours = (h) => new Date(Date.now() + h * HOUR);

function appointmentRow(extra = {}) {
  return {
    id: 300,
    reference: 'CC-APT-300',
    status: 'Confirmed',
    patientId: PATIENT_ID,
    timeSlotId: 900,
    serviceId: 7,
    consultationTypeId: 2,
    patient: { user: { id: USER_ID, fullName: 'Kasun', isActive: true, emailCopyEnabled: true } },
    lastTimeSlot: {
      startsAt: inHours(48),
      endsAt: inHours(48.5),
      session: {
        doctorId: 5,
        clinicId: 1,
        clinic: { name: 'Colombo', phoneNumber: '0112345678' },
        doctor: {
          user: { id: 40, fullName: 'Nimal Perera', isActive: true, emailCopyEnabled: true },
        },
      },
    },
    ...extra,
  };
}

function newSlot(extra = {}) {
  return {
    id: 950,
    isActive: true,
    startsAt: inHours(72),
    endsAt: inHours(72.5),
    session: {
      isActive: true,
      startsAt: inHours(70),
      endsAt: inHours(74),
      doctorId: 5,
      clinicId: 1,
      clinic: { name: 'Colombo' },
    },
    ...extra,
  };
}

const send = (method, path, body) =>
  request(app)
    [method](`/api${path}`)
    .set('Cookie', cookie)
    .set('X-ChronoCare-Request', '1')
    .send(body);

const { tx } = prisma;
const written = () => tx.notification.create.mock.calls.map((c) => c[0].data);

beforeEach(() => {
  jest.clearAllMocks();
  loggedInAs('PATIENT');
  jest.spyOn(notifications, 'deliverSoon').mockImplementation(() => {});
  prisma.appointment.findFirst.mockResolvedValue({ patientId: PATIENT_ID });
  // The appointment itself; null for the overlap check (where.id is { not: ... }).
  tx.appointment.findFirst.mockImplementation(async ({ where }) =>
    typeof where.id === 'number' ? appointmentRow() : null,
  );
  tx.$queryRaw.mockResolvedValue([{ id: 1, isActive: 1 }]);
  tx.timeSlot.findUnique.mockResolvedValue(newSlot());
  tx.doctorService.findUnique.mockResolvedValue({ doctorId: 5 });
  tx.doctorConsultationType.findUnique.mockResolvedValue({ doctorId: 5 });
  tx.consultationType.findUnique.mockResolvedValue({ isActive: true });
  tx.availabilityBlock.findFirst.mockResolvedValue(null);
  tx.slotAllocation.findUnique.mockResolvedValue(null);
  tx.slotAllocation.updateMany.mockResolvedValue({ count: 1 });
  tx.notification.create.mockResolvedValue({ id: 1 });
});

describe('who may change an appointment', () => {
  it.each(['DOCTOR', 'ADMIN'])('%s gets 403', async (role) => {
    loggedInAs(role);
    const res = await send('post', '/appointments/300/cancel', { reason: 'x' });
    expect(res.status).toBe(403);
  });

  // CC-54: reception reschedules and cancels at its own clinics (FR-REC-07, 08).
  it("a receptionist reaches only their clinics' appointments and must give a reason", async () => {
    loggedInAs('RECEPTIONIST');
    expect((await send('post', '/appointments/300/cancel', {})).status).toBe(400);

    const res = await send('post', '/appointments/300/cancel', { reason: 'Patient phoned' });
    expect(res.status).toBe(200);
    expect(tx.appointment.findFirst.mock.calls[0][0].where).toEqual({
      id: 300,
      lastTimeSlot: { is: { session: { is: { clinicId: { in: [1] } } } } },
    });
    expect(tx.appointment.update.mock.calls[0][0].data).toMatchObject({
      cancellationSource: 'RECEPTIONIST',
      cancellationReason: 'Patient phoned',
    });
    expect(written()[0].message).toContain('cancelled by the clinic reception');
  });

  it('reception may still change it inside the 2 hours (FR-REC-07)', async () => {
    loggedInAs('RECEPTIONIST');
    tx.appointment.findFirst.mockImplementation(async ({ where }) =>
      typeof where.id === 'number'
        ? appointmentRow({
            lastTimeSlot: { ...appointmentRow().lastTimeSlot, startsAt: inHours(1) },
          })
        : null,
    );
    const res = await send('post', '/appointments/300/cancel', { reason: 'Doctor ill' });
    expect(res.status).toBe(200);
  });

  it('a new slot at another clinic is refused for reception', async () => {
    loggedInAs('RECEPTIONIST');
    tx.timeSlot.findUnique.mockResolvedValue(
      newSlot({ session: { ...newSlot().session, clinicId: 2 } }),
    );
    const res = await send('patch', '/appointments/300/reschedule', { newTimeSlotId: 950 });
    expect(res.body.error.code).toBe('SLOT_NOT_AVAILABLE');
  });

  it("another patient's appointment answers 404 (filtered by the session's patientId)", async () => {
    tx.appointment.findFirst.mockResolvedValue(null);
    const res = await send('post', '/appointments/301/cancel', { reason: 'Clash' });
    expect(res.status).toBe(404);
    expect(tx.appointment.findFirst.mock.calls[0][0].where).toEqual({
      id: 301,
      patientId: PATIENT_ID,
    });
    expect(tx.appointment.update).not.toHaveBeenCalled();
  });

  it('reschedule looks the owner up in the same scope', async () => {
    prisma.appointment.findFirst.mockResolvedValue(null);
    const res = await send('patch', '/appointments/301/reschedule', { newTimeSlotId: 950 });
    expect(res.status).toBe(404);
    expect(prisma.appointment.findFirst.mock.calls[0][0].where).toEqual({
      id: 301,
      patientId: PATIENT_ID,
    });
  });
});

describe('reschedule (FR-RSC-01 to 03)', () => {
  it('moves the allocation in one statement, keeps the reference and writes history, audit and notices', async () => {
    const res = await send('patch', '/appointments/300/reschedule', {
      newTimeSlotId: '950',
      reason: 'Work',
    });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: 300, reference: 'CC-APT-300', status: 'Rescheduled' });
    // The patient row, then the appointment row, are locked first.
    const locks = tx.$queryRaw.mock.calls.map(([parts]) => parts.join('?'));
    expect(locks[0]).toMatch(/FROM Patient .* FOR UPDATE/);
    expect(locks[1]).toMatch(/FROM Appointment .* FOR UPDATE/);
    expect(tx.slotAllocation.updateMany).toHaveBeenCalledWith({
      where: { appointmentId: 300 },
      data: expect.objectContaining({ timeSlotId: 950 }),
    });
    expect(tx.appointment.update).toHaveBeenCalledWith({
      where: { id: 300 },
      data: { status: 'Rescheduled', timeSlotId: 950 },
    });
    expect(tx.appointmentStatusHistory.create.mock.calls[0][0].data).toMatchObject({
      previousStatus: 'Confirmed',
      newStatus: 'Rescheduled',
      previousTimeSlotId: 900,
      newTimeSlotId: 950,
      changedByUserId: USER_ID,
      reason: 'Work',
    });
    expect(tx.auditLog.create.mock.calls[0][0].data).toMatchObject({
      userId: USER_ID,
      action: 'APPOINTMENT_RESCHEDULED',
      recordType: 'Appointment',
      recordId: '300',
    });
    // Patient and doctor, in-app and email (FR-RSC-07); old and new time (FR-NOT-02).
    const rows = written();
    expect(rows.map((r) => `${r.userId} ${r.channel}`)).toEqual([
      '30 IN_APP',
      '30 EMAIL',
      '40 IN_APP',
      '40 EMAIL',
    ]);
    // CC-130: the reference, doctor and clinic first, then "from <old> to <new>".
    const oldTime = notifications.when(appointmentRow().lastTimeSlot.startsAt);
    const newTime = notifications.when(newSlot().startsAt);
    expect(rows[0].message).toBe(
      `Your appointment CC-APT-300 with Dr Nimal Perera at Colombo was moved from ${oldTime} to ${newTime}.`,
    );
    expect(rows[2].message).toBe(
      `Appointment CC-APT-300 at Colombo was moved from ${oldTime} to ${newTime}.`,
    );
    // The email copy carries the same text.
    expect(rows[1].message).toBe(rows[0].message);
    expect(rows[3].message).toBe(rows[2].message);
    expect(notifications.deliverSoon).toHaveBeenCalled();
  });

  it('CC-130 names both clinics when the appointment moves to another clinic', async () => {
    tx.timeSlot.findUnique.mockResolvedValue(
      newSlot({ session: { ...newSlot().session, clinicId: 2, clinic: { name: 'Kandy' } } }),
    );
    const res = await send('patch', '/appointments/300/reschedule', { newTimeSlotId: 950 });
    expect(res.status).toBe(200);
    const oldTime = notifications.when(appointmentRow().lastTimeSlot.startsAt);
    const newTime = notifications.when(newSlot().startsAt);
    const rows = written();
    expect(rows[0].message).toBe(
      `Your appointment CC-APT-300 with Dr Nimal Perera was moved from Colombo on ${oldTime} ` +
        `to Kandy on ${newTime}.`,
    );
    expect(rows[2].message).toBe(
      `Appointment CC-APT-300 was moved from Colombo on ${oldTime} to Kandy on ${newTime}.`,
    );
  });

  it.each([
    [
      'inside 2 hours (FR-RSC-06), with the clinic phone',
      { lastTimeSlot: { ...appointmentRow().lastTimeSlot, startsAt: inHours(1.5) } },
      'TOO_LATE_TO_CHANGE',
    ],
    [
      'already started',
      { lastTimeSlot: { ...appointmentRow().lastTimeSlot, startsAt: inHours(-1) } },
      'APPOINTMENT_STARTED',
    ],
    ['Cancelled', { status: 'Cancelled' }, 'APPOINTMENT_NOT_CHANGEABLE'],
    ['Completed', { status: 'Completed' }, 'APPOINTMENT_NOT_CHANGEABLE'],
    ['Pending', { status: 'Pending' }, 'APPOINTMENT_NOT_CHANGEABLE'],
  ])('refuses an appointment %s', async (_why, extra, code) => {
    tx.appointment.findFirst.mockResolvedValue(appointmentRow(extra));
    const res = await send('patch', '/appointments/300/reschedule', { newTimeSlotId: 950 });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe(code);
    if (code === 'TOO_LATE_TO_CHANGE') expect(res.body.error.message).toContain('0112345678');
    expect(tx.slotAllocation.updateMany).not.toHaveBeenCalled();
  });

  it.each([
    [
      'another doctor',
      newSlot({ session: { ...newSlot().session, doctorId: 6 } }),
      'DIFFERENT_DOCTOR',
    ],
    ['an inactive slot', newSlot({ isActive: false }), 'SLOT_NOT_AVAILABLE'],
    ['the same slot', newSlot({ id: 900 }), 'SAME_SLOT'],
    ['a past slot', newSlot({ startsAt: inHours(-2), endsAt: inHours(-1.5) }), 'PAST_SLOT'],
    [
      'outside its session',
      newSlot({ startsAt: inHours(80), endsAt: inHours(80.5) }),
      'SLOT_OUTSIDE_SESSION',
    ],
  ])('refuses a new slot that is %s', async (_why, slot, code) => {
    tx.timeSlot.findUnique.mockResolvedValue(slot);
    const res = await send('patch', '/appointments/300/reschedule', { newTimeSlotId: slot.id });
    expect(res.body.error.code).toBe(code);
    expect(tx.slotAllocation.updateMany).not.toHaveBeenCalled();
  });

  it('refuses a blocked time, a taken slot and an overlap', async () => {
    tx.availabilityBlock.findFirst.mockResolvedValueOnce({ id: 1 });
    let res = await send('patch', '/appointments/300/reschedule', { newTimeSlotId: 950 });
    expect(res.body.error.code).toBe('SLOT_BLOCKED');

    // Held by another patient's Confirmed appointment (not an expired hold).
    tx.slotAllocation.findUnique
      .mockResolvedValueOnce({ id: 8, appointment: { id: 2, status: 'Confirmed' } })
      .mockResolvedValueOnce({ id: 8 });
    res = await send('patch', '/appointments/300/reschedule', { newTimeSlotId: 950 });
    expect(res.body.error.code).toBe('SLOT_TAKEN');

    tx.appointment.findFirst
      .mockResolvedValueOnce(appointmentRow()) // the appointment itself
      .mockResolvedValueOnce({ id: 301 }); // another one at the new time
    res = await send('patch', '/appointments/300/reschedule', { newTimeSlotId: 950 });
    expect(res.body.error.code).toBe('PATIENT_APPOINTMENT_OVERLAP');
    // The overlap check leaves this appointment out.
    expect(tx.appointment.findFirst.mock.calls.at(-1)[0].where.id).toEqual({ not: 300 });
  });

  it('a slot taken at the same moment (unique index) answers SLOT_TAKEN', async () => {
    tx.slotAllocation.updateMany.mockRejectedValue(
      Object.assign(new Error('dup'), {
        code: 'P2002',
        meta: { target: 'SlotAllocation_timeSlotId_key' },
      }),
    );
    const res = await send('patch', '/appointments/300/reschedule', { newTimeSlotId: 950 });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('SLOT_TAKEN');
  });

  it('refuses when the doctor or service was deactivated (CC-92 locks)', async () => {
    tx.$queryRaw.mockImplementation(async (parts) =>
      parts.join('').includes('FROM Doctor') ? [{ id: 5, isActive: 0 }] : [{ id: 1, isActive: 1 }],
    );
    const res = await send('patch', '/appointments/300/reschedule', { newTimeSlotId: 950 });
    expect(res.body.error.code).toBe('DOCTOR_NOT_AVAILABLE');
  });

  it('needs a new slot ID', async () => {
    const res = await send('patch', '/appointments/300/reschedule', {});
    expect(res.status).toBe(400);
  });
});

describe('cancel (FR-RSC-04, 05; FR-STAT-04)', () => {
  it('records who cancelled and why, frees the slot and tells both, without the reason', async () => {
    const res = await send('post', '/appointments/300/cancel', { reason: 'Feeling better' });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ id: 300, reference: 'CC-APT-300', status: 'Cancelled' });
    expect(tx.appointment.update.mock.calls[0][0].data).toMatchObject({
      status: 'Cancelled',
      cancellationSource: 'PATIENT',
      cancelledByUserId: USER_ID,
      cancellationReason: 'Feeling better',
    });
    expect(tx.slotAllocation.deleteMany).toHaveBeenCalledWith({ where: { appointmentId: 300 } });
    expect(tx.appointmentStatusHistory.create.mock.calls[0][0].data).toMatchObject({
      previousStatus: 'Confirmed',
      newStatus: 'Cancelled',
      changedByUserId: USER_ID,
    });
    expect(tx.auditLog.create.mock.calls[0][0].data.action).toBe('APPOINTMENT_CANCELLED');
    const rows = written();
    expect(rows[0].message).toContain('was cancelled by you');
    expect(rows[2].message).toContain('was cancelled by the patient');
    for (const r of rows) expect(r.message).not.toContain('Feeling better');
  });

  it('a patient may cancel without a reason (FR-RSC-04)', async () => {
    const res = await send('post', '/appointments/300/cancel', {});
    expect(res.status).toBe(200);
    expect(tx.appointment.update.mock.calls[0][0].data.cancellationReason).toBeNull();
  });

  it('inside 2 hours: refused with the clinic phone number', async () => {
    tx.appointment.findFirst.mockResolvedValue(
      appointmentRow({ lastTimeSlot: { ...appointmentRow().lastTimeSlot, startsAt: inHours(1) } }),
    );
    const res = await send('post', '/appointments/300/cancel', { reason: 'Clash' });
    expect(res.body.error).toMatchObject({ code: 'TOO_LATE_TO_CHANGE' });
    expect(res.body.error.message).toContain('Please call Colombo on 0112345678');
  });

  it('a cancelled appointment cannot be cancelled again (FR-STAT-04)', async () => {
    tx.appointment.findFirst.mockResolvedValue(appointmentRow({ status: 'Cancelled' }));
    const res = await send('post', '/appointments/300/cancel', { reason: 'Again' });
    expect(res.body.error.code).toBe('APPOINTMENT_NOT_CHANGEABLE');
  });
});
