// Clinic and doctor schedule management (CC-55, UC-42 and UC-44; CC-6 FR-ADM-13 to 19).
// The database is a fake: inside a transaction the same fake is used, so every call can
// be checked in one place. The session cookie is made like login's.
const request = require('supertest');
const jwt = require('jsonwebtoken');

jest.mock('../src/lib/prisma', () => {
  const db = {
    userSession: { findUnique: jest.fn(), update: jest.fn(), updateMany: jest.fn() },
    clinic: { findUnique: jest.fn(), findMany: jest.fn(), create: jest.fn(), update: jest.fn() },
    clinicOpeningHour: { createMany: jest.fn(), upsert: jest.fn() },
    doctor: { findUnique: jest.fn() },
    session: {
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
    },
    timeSlot: { findMany: jest.fn(), createMany: jest.fn(), updateMany: jest.fn() },
    scheduleTemplate: { updateMany: jest.fn() },
    availabilityBlock: { findMany: jest.fn() },
    appointment: { count: jest.fn(), findMany: jest.fn(), findUnique: jest.fn() },
    auditLog: { create: jest.fn() },
    $queryRaw: jest.fn(),
  };
  db.$transaction = jest.fn((work) => work(db));
  return db;
});
jest.mock('../src/lib/mailer', () => ({ sendMail: jest.fn() }));

const app = require('../src/app');
const prisma = require('../src/lib/prisma');
const { getColomboWeekday, parseColomboDateTime } = require('../src/utils/colombo-time');

const ADMIN_ID = 7;
const cookie = `cc_session=${jwt.sign({ sid: 'admin-session', sub: String(ADMIN_ID) }, process.env.JWT_SECRET, { algorithm: 'HS256', issuer: 'chronocare-api', audience: 'chronocare-web', expiresIn: 3600 })}`;

function loggedInAs(role) {
  prisma.userSession.findUnique.mockResolvedValue({
    id: 99,
    userId: ADMIN_ID,
    lastActivityAt: new Date(),
    expiresAt: new Date(Date.now() + 3600000),
    revokedAt: null,
    user: {
      id: ADMIN_ID,
      fullName: 'Admin User',
      email: 'admin@example.com',
      isActive: true,
      emailVerifiedAt: new Date(),
      role: { code: role },
      patient: null,
      doctor: null,
      receptionistClinics: [],
    },
  });
}

const api = (method, path, body) => {
  const r = request(app)[method](`/api${path}`).set('Cookie', cookie);
  if (method !== 'get') r.set('X-ChronoCare-Request', '1');
  return body ? r.send(body) : r;
};
const auditActions = () => prisma.auditLog.create.mock.calls.map((c) => c[0].data.action);

// Open 08:00-17:00 every day except Sunday.
const WEEK = [0, 1, 2, 3, 4, 5, 6].map((weekday) =>
  weekday === 0
    ? { weekday, isClosed: true }
    : { weekday, isClosed: false, opensAt: '08:00', closesAt: '17:00' },
);
const storedHours = WEEK.map((d) => ({
  weekday: d.weekday,
  isClosed: d.isClosed,
  opensAt: d.opensAt || '00:00',
  closesAt: d.closesAt || '00:00',
}));

function clinicRow(overrides = {}) {
  return {
    id: 2,
    name: 'ChronoCare Kandy',
    address: '12 Fictional Road',
    city: 'Kandy',
    phoneNumber: '0812345678',
    email: 'kandy@chronocare.test',
    isActive: true,
    createdAt: new Date(),
    openingHours: storedHours,
    doctors: [{ doctor: { id: 5, isActive: true, user: { fullName: 'Nimal Perera' } } }],
    ...overrides,
  };
}

const NEW_CLINIC = {
  name: 'ChronoCare Galle',
  address: '1 Test Street',
  city: 'Galle',
  phoneNumber: '091 234 5678',
  email: 'Galle@ChronoCare.test',
  openingHours: WEEK,
};

// A Monday far in the future, so "must start in the future" never fails.
const DAY = (() => {
  for (let d = 4; ; d += 1) {
    const date = `2099-01-${String(d).padStart(2, '0')}`;
    if (getColomboWeekday(parseColomboDateTime(date, '09:00')) === 1) return date;
  }
})();
const at = (time) => parseColomboDateTime(DAY, time);

function doctorRow(overrides = {}) {
  return {
    id: 5,
    isActive: true,
    user: { fullName: 'Nimal Perera' },
    clinics: [
      { clinic: { id: 2, name: 'ChronoCare Kandy', isActive: true, openingHours: storedHours } },
      { clinic: { id: 3, name: 'Closed Clinic', isActive: false, openingHours: storedHours } },
    ],
    ...overrides,
  };
}

const SESSION = {
  doctorId: 5,
  clinicId: 2,
  date: DAY,
  startTime: '09:00',
  endTime: '10:00',
  slotLength: 15,
};

function sessionRow(overrides = {}) {
  return {
    id: 40,
    doctorId: 5,
    clinicId: 2,
    startsAt: at('09:00'),
    endsAt: at('10:00'),
    slotLength: 15,
    isActive: true,
    clinic: { id: 2, name: 'ChronoCare Kandy' },
    timeSlots: [],
    ...overrides,
  };
}

const bookedSlot = (id, time, status = 'Confirmed') => ({
  id,
  startsAt: at(time),
  endsAt: new Date(at(time).getTime() + 15 * 60000),
  activeAllocation: { appointment: { id: 900 + id, reference: `CC-2099-00000${id}`, status } },
});

beforeEach(() => {
  jest.clearAllMocks();
  loggedInAs('ADMIN');
  prisma.clinic.findUnique.mockResolvedValue(clinicRow());
  prisma.clinic.create.mockResolvedValue({ id: 2 });
  prisma.appointment.count.mockResolvedValue(0);
  prisma.session.findMany.mockResolvedValue([]);
  prisma.session.findFirst.mockResolvedValue(null);
  prisma.session.create.mockResolvedValue({ id: 41 });
  prisma.session.findUnique.mockResolvedValue(sessionRow());
  prisma.doctor.findUnique.mockResolvedValue(doctorRow());
  prisma.availabilityBlock.findMany.mockResolvedValue([]);
  prisma.timeSlot.findMany.mockResolvedValue([]);
  prisma.$queryRaw.mockResolvedValue([]);
});

describe('only administrators', () => {
  it.each(['PATIENT', 'DOCTOR', 'RECEPTIONIST'])('TC-RBAC-09 %s gets 403', async (role) => {
    loggedInAs(role);
    const answers = await Promise.all([
      api('get', '/admin/clinics'),
      api('post', '/admin/clinics', NEW_CLINIC),
      api('post', '/admin/clinics/2/deactivate'),
      api('get', '/admin/doctors/5/sessions'),
      api('post', '/admin/sessions', SESSION),
      api('post', '/admin/sessions/40/remove'),
    ]);
    expect(answers.map((r) => r.status)).toEqual([403, 403, 403, 403, 403, 403]);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });
});

describe('clinics: list, add and update (FR-ADM-13, 14)', () => {
  it('TC-ADM-14 lists clinics filtered by status, with the number of active doctors', async () => {
    prisma.clinic.findMany.mockResolvedValue([{ ...clinicRow(), _count: { doctors: 3 } }]);

    const res = await api('get', '/admin/clinics?status=ACTIVE&search=kandy');

    expect(res.status).toBe(200);
    expect(res.body).toEqual([
      expect.objectContaining({
        id: 2,
        name: 'ChronoCare Kandy',
        status: 'ACTIVE',
        doctorCount: 3,
      }),
    ]);
    expect(prisma.clinic.findMany.mock.calls[0][0].where.AND).toContainEqual({ isActive: true });
  });

  it('TC-ADM-13 adds a clinic with its weekly opening hours and an audit row in one transaction', async () => {
    const res = await api('post', '/admin/clinics', NEW_CLINIC);

    expect(res.status).toBe(201);
    expect(prisma.clinic.create.mock.calls[0][0].data).toEqual({
      name: 'ChronoCare Galle',
      address: '1 Test Street',
      city: 'Galle',
      phoneNumber: '0912345678',
      email: 'galle@chronocare.test',
    });
    const hours = prisma.clinicOpeningHour.createMany.mock.calls[0][0].data;
    expect(hours).toHaveLength(7);
    expect(hours[0]).toEqual({
      clinicId: 2,
      weekday: 0,
      isClosed: true,
      opensAt: '00:00',
      closesAt: '00:00',
    });
    expect(hours[1]).toMatchObject({ weekday: 1, opensAt: '08:00', closesAt: '17:00' });
    expect(auditActions()).toEqual(['CLINIC_CREATED']);
  });

  it('TC-ADM-13 refuses a closing time that is not after the opening time, naming the day', async () => {
    const hours = WEEK.map((d) =>
      d.weekday === 2 ? { ...d, opensAt: '17:00', closesAt: '09:00' } : d,
    );

    const res = await api('post', '/admin/clinics', { ...NEW_CLINIC, openingHours: hours });

    expect(res.status).toBe(400);
    expect(res.body.error.fields.openingHours).toEqual([
      'Tuesday: the closing time must be after the opening time',
    ]);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('TC-ADM-13 refuses missing or wrongly formatted fields', async () => {
    const res = await api('post', '/admin/clinics', {
      ...NEW_CLINIC,
      name: '',
      phoneNumber: '12',
      email: 'not-an-email',
      openingHours: WEEK.slice(0, 6),
    });

    expect(res.status).toBe(400);
    expect(Object.keys(res.body.error.fields).sort()).toEqual([
      'email',
      'name',
      'openingHours',
      'phoneNumber',
    ]);
  });

  it('TC-ADM-13 refuses a clinic name that is already used', async () => {
    prisma.clinic.create.mockRejectedValue(Object.assign(new Error('dup'), { code: 'P2002' }));
    const res = await api('post', '/admin/clinics', NEW_CLINIC);
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('NAME_TAKEN');
  });

  it('TC-ADM-14 updates details and replaces each day of the opening hours', async () => {
    const res = await api('patch', '/admin/clinics/2', { city: 'Kandy City', openingHours: WEEK });

    expect(res.status).toBe(200);
    expect(prisma.clinic.update.mock.calls[0][0]).toEqual({
      where: { id: 2 },
      data: { city: 'Kandy City' },
    });
    expect(prisma.clinicOpeningHour.upsert).toHaveBeenCalledTimes(7);
    expect(auditActions()).toEqual(['CLINIC_UPDATED']);
  });

  it('TC-ADM-14 says how many future sessions the new opening hours no longer cover', async () => {
    prisma.session.findMany.mockResolvedValue([
      { startsAt: at('07:00'), endsAt: at('08:00'), slotLength: 15 }, // starts before 08:00
      { startsAt: at('09:00'), endsAt: at('10:00'), slotLength: 15 },
    ]);
    const res = await api('get', '/admin/clinics/2');
    expect(res.body.sessionsOutsideHours).toBe(1);
  });

  it('TC-ADM-14 answers 404 for an unknown or malformed clinic ID', async () => {
    prisma.clinic.findUnique.mockResolvedValue(null);
    expect((await api('get', '/admin/clinics/999')).status).toBe(404);
    expect((await api('get', '/admin/clinics/abc')).status).toBe(404);
  });
});

describe('clinics: deactivate and reactivate (FR-ADM-15, UC-42 3a)', () => {
  it('TC-ADM-15 refuses while future appointments remain, and saves nothing', async () => {
    prisma.appointment.count.mockResolvedValue(2);

    const res = await api('post', '/admin/clinics/2/deactivate');

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('FUTURE_APPOINTMENTS');
    expect(prisma.clinic.update).not.toHaveBeenCalled();
    // Counted after locking the clinic row, at this clinic only.
    const where = prisma.appointment.count.mock.calls[0][0].where;
    expect(where.lastTimeSlot.session).toEqual({ clinicId: 2 });
  });

  it('TC-ADM-15 refuses while a patient holds a slot at the clinic, and saves nothing', async () => {
    // 1st count: no Confirmed/Rescheduled appointments. 2nd count: one live Pending hold.
    prisma.appointment.count.mockResolvedValueOnce(0).mockResolvedValueOnce(1);

    const res = await api('post', '/admin/clinics/2/deactivate');

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('SLOT_BEING_BOOKED');
    expect(prisma.clinic.update).not.toHaveBeenCalled();
    expect(prisma.session.updateMany).not.toHaveBeenCalled();
    expect(auditActions()).toEqual([]);
    // Only live holds (newer than 10 minutes) at this clinic are counted.
    const where = prisma.appointment.count.mock.calls[1][0].where;
    expect(where).toMatchObject({
      status: 'Pending',
      createdAt: { gt: expect.any(Date) },
      lastTimeSlot: { session: { clinicId: 2 } },
    });
    const cutoff = where.createdAt.gt.getTime();
    expect(Date.now() - cutoff).toBeGreaterThanOrEqual(10 * 60 * 1000 - 1000);
    expect(Date.now() - cutoff).toBeLessThan(10 * 60 * 1000 + 5000);
  });

  it('TC-ADM-15 deactivates the clinic and ends only its future sessions and slots', async () => {
    const res = await api('post', '/admin/clinics/2/deactivate');

    expect(res.status).toBe(200);
    expect(prisma.clinic.update.mock.calls[0][0].data).toEqual({ isActive: false });
    const sessionWhere = prisma.session.updateMany.mock.calls[0][0].where;
    expect(sessionWhere).toMatchObject({
      clinicId: 2,
      isActive: true,
      startsAt: { gt: expect.any(Date) },
    });
    expect(prisma.timeSlot.updateMany.mock.calls[0][0]).toMatchObject({
      where: { session: sessionWhere },
      data: { isActive: false },
    });
    expect(auditActions()).toEqual(['CLINIC_DEACTIVATED']);
  });

  it('TC-ADM-15 reactivates without bringing back ended sessions', async () => {
    prisma.clinic.findUnique.mockResolvedValue(clinicRow({ isActive: false }));

    const res = await api('post', '/admin/clinics/2/reactivate');

    expect(res.status).toBe(200);
    expect(prisma.clinic.update.mock.calls[0][0].data).toEqual({ isActive: true });
    expect(prisma.session.updateMany).not.toHaveBeenCalled();
    expect(auditActions()).toEqual(['CLINIC_REACTIVATED']);
  });

  it('TC-ADM-15 offers only doctors at OTHER clinics when reassigning for a closing clinic', async () => {
    prisma.appointment.findUnique.mockResolvedValue({
      id: 1,
      reference: 'CC-2099-000001',
      status: 'Confirmed',
      timeSlotId: 3,
      serviceNameSnapshot: 'Check-up',
      patient: { user: { id: 1, email: 'p@example.com', fullName: 'Patient' } },
      lastTimeSlot: {
        startsAt: at('09:00'),
        endsAt: at('09:15'),
        session: {
          clinic: { id: 2, name: 'ChronoCare Kandy' },
          doctor: {
            id: 5,
            specialisationId: 1,
            user: { id: 2, email: 'd@example.com', fullName: 'Nimal' },
          },
        },
      },
    });
    prisma.timeSlot.findMany.mockResolvedValue([]);

    const res = await api('get', '/admin/appointments/1/reassign-options?excludeClinicId=2');

    expect(res.status).toBe(200);
    expect(prisma.timeSlot.findMany.mock.calls[0][0].where.session.clinic).toEqual({
      isActive: true,
      id: { not: 2 },
    });
  });
});

describe('doctor sessions (FR-ADM-16 to 19, UC-44)', () => {
  it('TC-ADM-16 TC-ADM-18 creates a session divided into slots, bookable straight away', async () => {
    const res = await api('post', '/admin/sessions', SESSION);

    expect(res.status).toBe(201);
    expect(prisma.session.create.mock.calls[0][0].data).toMatchObject({
      doctorId: 5,
      clinicId: 2,
      startsAt: at('09:00'),
      endsAt: at('10:00'),
      slotLength: 15,
      isActive: true,
    });
    const slots = prisma.timeSlot.createMany.mock.calls[0][0].data;
    expect(slots).toHaveLength(4);
    expect(slots.every((s) => s.isActive && s.sessionId === 41)).toBe(true);
    expect(auditActions()).toEqual(['SESSION_CREATED']);
  });

  it('TC-ADM-17 refuses a session that overlaps the doctor’s session at any clinic, saying which one', async () => {
    prisma.session.findFirst.mockResolvedValue({
      startsAt: at('09:30'),
      endsAt: at('11:00'),
      clinic: { name: 'ChronoCare Colombo' },
    });

    const res = await api('post', '/admin/sessions', SESSION);

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('SESSION_OVERLAP');
    expect(res.body.error.message).toMatch(/ChronoCare Colombo .*09:30-11:00/);
    expect(prisma.session.findFirst.mock.calls[0][0].where).toMatchObject({
      doctorId: 5,
      isActive: true,
    });
    expect(prisma.session.findFirst.mock.calls[0][0].where.clinicId).toBeUndefined();
    expect(prisma.session.create).not.toHaveBeenCalled();
  });

  it('TC-ADM-17 refuses a session outside the clinic’s opening hours and shows the hours', async () => {
    const res = await api('post', '/admin/sessions', {
      ...SESSION,
      startTime: '16:30',
      endTime: '17:30',
    });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_SESSION');
    expect(res.body.error.message).toMatch(/open 08:00-17:00/);
    expect(prisma.session.create).not.toHaveBeenCalled();
  });

  it("TC-ADM-16 refuses a clinic that is not one of the doctor's active clinics", async () => {
    const res = await api('post', '/admin/sessions', { ...SESSION, clinicId: 3 });
    expect(res.status).toBe(400);
    expect(res.body.error.fields.clinicId).toBeDefined();
  });

  it('TC-ADM-16 refuses a slot length that does not divide the session', async () => {
    const res = await api('post', '/admin/sessions', { ...SESSION, slotLength: 25 });
    expect(res.status).toBe(400);
  });

  it('TC-ADM-16 creates slots inside a blocked period as not bookable', async () => {
    prisma.availabilityBlock.findMany.mockResolvedValue([
      { startsAt: at('09:00'), endsAt: at('09:30') },
    ]);
    await api('post', '/admin/sessions', SESSION);
    const slots = prisma.timeSlot.createMany.mock.calls[0][0].data;
    expect(slots.map((s) => s.isActive)).toEqual([false, false, true, true]);
  });

  it('TC-ADM-16 lists the doctor’s sessions with booked counts and only active clinics', async () => {
    prisma.session.findMany.mockResolvedValue([
      sessionRow({
        timeSlots: [
          { id: 1, isActive: true, activeAllocation: { id: 9 } },
          { id: 2, isActive: true, activeAllocation: null },
        ],
      }),
    ]);

    const res = await api('get', `/admin/doctors/5/sessions?from=${DAY}&to=${DAY}`);

    expect(res.status).toBe(200);
    expect(res.body.clinics.map((c) => c.id)).toEqual([2]);
    expect(res.body.sessions[0]).toMatchObject({
      date: DAY,
      startTime: '09:00',
      endTime: '10:00',
      slotCount: 2,
      bookedCount: 1,
      canChange: true,
    });
  });

  it.each([
    ['2099-03-10', '2099-03-09', 'The end date must be on or after the start date.'],
    ['2099-01-01', '2099-12-31', 'Choose a date range of up to 92 days.'],
  ])('CC-113 refuses the range %s to %s with its own message', async (from, to, message) => {
    const res = await api('get', `/admin/doctors/5/sessions?from=${from}&to=${to}`);

    expect(res.status).toBe(400);
    expect(res.body.error.message).toBe(message);
    expect(prisma.session.findMany).not.toHaveBeenCalled();
  });

  it('TC-ADM-19 protects booked slots: removing a session with a booking is refused with the list', async () => {
    prisma.timeSlot.findMany.mockResolvedValue([bookedSlot(1, '09:15')]);

    const res = await api('post', '/admin/sessions/40/remove');

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('BOOKED_SLOTS_AFFECTED');
    expect(res.body.error.details.affectedAppointments[0].appointment.reference).toBe(
      'CC-2099-000001',
    );
    expect(prisma.session.update).not.toHaveBeenCalled();
  });

  it('TC-ADM-16 TC-ADM-18 removes a session with no bookings: the session and its slots end, nothing is deleted', async () => {
    const res = await api('post', '/admin/sessions/40/remove');

    expect(res.status).toBe(200);
    expect(prisma.timeSlot.updateMany.mock.calls[0][0]).toEqual({
      where: { sessionId: 40 },
      data: { isActive: false },
    });
    expect(prisma.session.update.mock.calls[0][0].data).toEqual({ isActive: false });
    expect(auditActions()).toEqual(['SESSION_REMOVED']);
  });

  it('TC-ADM-19 protects booked slots: shortening a session that would remove a booking is refused', async () => {
    prisma.timeSlot.findMany.mockResolvedValue([bookedSlot(4, '09:45')]);

    const res = await api('patch', '/admin/sessions/40', {
      ...SESSION,
      doctorId: undefined,
      endTime: '09:30',
    });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('BOOKED_SLOTS_AFFECTED');
    // Administrators can fix it themselves; only a doctor is sent to the clinic (FR-AVL-04).
    expect(res.body.error.message).toMatch(/Reassign or cancel each one first/);
    expect(res.body.error.message).not.toMatch(/contact the clinic/);
    expect(prisma.session.update).not.toHaveBeenCalled();
  });

  it('TC-ADM-16 TC-ADM-19 keeps a booked slot that stays inside the new times, and the session keeps its ID', async () => {
    const existing = [
      { id: 1, startsAt: at('09:00'), endsAt: at('09:15'), isActive: true },
      { id: 2, startsAt: at('09:15'), endsAt: at('09:30'), isActive: true },
      { id: 3, startsAt: at('09:30'), endsAt: at('09:45'), isActive: true },
      { id: 4, startsAt: at('09:45'), endsAt: at('10:00'), isActive: true },
    ];
    prisma.timeSlot.findMany
      .mockResolvedValueOnce([bookedSlot(1, '09:00')]) // the booked slots
      .mockResolvedValueOnce(existing); // all slots of the session
    const { doctorId, ...change } = SESSION;

    const res = await api('patch', '/admin/sessions/40', { ...change, endTime: '09:30' });

    expect(doctorId).toBe(5);
    expect(res.status).toBe(200);
    expect(prisma.session.update.mock.calls[0][0]).toEqual({
      where: { id: 40 },
      data: { startsAt: at('09:00'), endsAt: at('09:30') },
    });
    // Slots 3 and 4 fall outside the new times and are switched off.
    expect(prisma.timeSlot.updateMany.mock.calls[0][0]).toEqual({
      where: { id: { in: [3, 4] } },
      data: { isActive: false },
    });
    expect(prisma.session.create).not.toHaveBeenCalled();
    // The overlap check ignores the session being changed.
    expect(prisma.session.findFirst.mock.calls[0][0].where.id).toEqual({ not: 40 });
    expect(auditActions()).toEqual(['SESSION_UPDATED']);
  });

  it('TC-ADM-19 a slot that is only being booked right now (Pending) gives a "try again" answer', async () => {
    prisma.timeSlot.findMany.mockResolvedValue([bookedSlot(1, '09:00', 'Pending')]);
    const res = await api('post', '/admin/sessions/40/remove');
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('SLOT_BEING_BOOKED');
  });

  it('TC-ADM-16 a session that has already started cannot be changed or removed', async () => {
    prisma.session.findUnique.mockResolvedValue(
      sessionRow({ startsAt: new Date(Date.now() - 60000) }),
    );
    const res = await api('post', '/admin/sessions/40/remove');
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('SESSION_STARTED');
  });

  it('TC-ADM-19 lists only the appointments a change would remove', async () => {
    prisma.appointment.findMany.mockResolvedValue([]);

    const res = await api('get', '/admin/sessions/40/affected-appointments?appointmentIds=901,904');

    expect(res.status).toBe(200);
    const where = prisma.appointment.findMany.mock.calls[0][0].where;
    expect(where.lastTimeSlot.sessionId).toBe(40);
    expect(where.id).toEqual({ in: [901, 904] });
  });
});
