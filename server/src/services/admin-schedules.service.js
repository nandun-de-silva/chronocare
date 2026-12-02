// Doctor schedules managed by the administrator (CC-55, UC-44; CC-6 FR-ADM-16 to 19;
// CC-75 6). A session is one block of time at one clinic, divided into bookable slots.
//
// The scheduling rules are the same ones the doctor's own availability uses (CC-35,
// utils/availability-rules.js), so a session is valid or invalid in the same way whoever
// creates it:
// - inside the clinic's opening hours that day, starting and ending on the same date;
// - the slot length divides the session exactly;
// - no overlap with another active session of the same doctor, at ANY clinic (FR-ADM-17).
//
// Booked slots are protected (FR-ADM-19): a change or removal that would take away a
// slot with a booked appointment is refused with BOOKED_SLOTS_AFFECTED and the list of
// those appointments. The administrator reassigns or cancels them (UC-40) and tries again,
// so the change is saved only when no affected appointment remains.
//
// Each change, its slots and its audit row are ONE transaction. New slots are bookable
// as soon as it is saved, because search and booking read the slot table (FR-ADM-18).
const prisma = require('../lib/prisma');
const { httpError } = require('../lib/http-error');
const affected = require('./affected-appointments.service');
const { validateSessionRules, generateTimeSlots } = require('../utils/availability-rules');
const {
  parseColomboDateTime,
  getColomboWeekday,
  formatColomboDateTime,
} = require('../utils/colombo-time');
const { DAY_NAMES } = require('../schemas/admin-clinics.schema');

const DAY_MS = 24 * 60 * 60 * 1000;
const DEFAULT_DAYS = 28; // the schedule page shows the next four weeks
const MAX_DAYS = 92;

const doctorNotFound = () => httpError(404, 'NOT_FOUND', 'Doctor not found.');
const sessionNotFound = () => httpError(404, 'NOT_FOUND', 'Session not found.');

// "Mon 30 Nov 2026, 09:00-12:00"
function describe(startsAt, endsAt) {
  const start = formatColomboDateTime(startsAt);
  const end = formatColomboDateTime(endsAt);
  const date = new Date(`${start.slice(0, 10)}T00:00:00Z`);
  const day = date.toLocaleDateString('en-GB', {
    timeZone: 'UTC',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  return `${day}, ${start.slice(11)}-${end.slice(11)}`;
}

function toView(s, now = new Date()) {
  const start = formatColomboDateTime(s.startsAt);
  const slots = s.timeSlots || [];
  return {
    id: s.id,
    clinic: { id: s.clinic.id, name: s.clinic.name },
    date: start.slice(0, 10),
    startTime: start.slice(11),
    endTime: formatColomboDateTime(s.endsAt).slice(11),
    slotLength: s.slotLength,
    startsAt: s.startsAt,
    endsAt: s.endsAt,
    slotCount: slots.filter((t) => t.isActive).length,
    bookedCount: slots.filter((t) => t.activeAllocation).length,
    // A session that has started cannot be changed any more.
    canChange: s.startsAt > now,
  };
}

const SESSION_SELECT = {
  id: true,
  doctorId: true,
  clinicId: true,
  startsAt: true,
  endsAt: true,
  slotLength: true,
  isActive: true,
  clinic: { select: { id: true, name: true } },
  timeSlots: { select: { id: true, isActive: true, activeAllocation: { select: { id: true } } } },
};

// MySQL's default REPEATABLE READ keeps showing the data as it was at the transaction's first
// ordinary read, even after waiting for a lock. A booking saved during that wait would be
// missed, so every read here must see what is saved now (CC-107).
const FRESH_READS = { isolationLevel: 'ReadCommitted' };

function auditRow(tx, action, { actor, ip }, sessionId) {
  return tx.auditLog.create({
    data: {
      userId: actor.userId,
      action,
      recordType: 'Session',
      recordId: String(sessionId),
      ipAddress: ip || null,
    },
  });
}

async function loadDoctor(db, doctorId) {
  const doctor = await db.doctor.findUnique({
    where: { id: doctorId },
    select: {
      id: true,
      isActive: true,
      user: { select: { fullName: true } },
      clinics: {
        select: {
          clinic: {
            select: {
              id: true,
              name: true,
              isActive: true,
              openingHours: {
                select: { weekday: true, opensAt: true, closesAt: true, isClosed: true },
                orderBy: { weekday: 'asc' },
              },
            },
          },
        },
      },
    },
  });
  if (!doctor) throw doctorNotFound();
  return doctor;
}

// GET /api/admin/doctors/:id/sessions?from=&to= (UC-44 step 2). Also returns the doctor's
// active clinics with their opening hours, for the session form (UC-44 step 5, 7b).
async function listSessions(doctorId, { from, to }) {
  const doctor = await loadDoctor(prisma, doctorId);
  const today = formatColomboDateTime(new Date()).slice(0, 10);
  const fromDate = from || today;
  const start = parseColomboDateTime(fromDate, '00:00');
  const end = to
    ? new Date(parseColomboDateTime(to, '00:00').getTime() + DAY_MS)
    : new Date(start.getTime() + DEFAULT_DAYS * DAY_MS);
  if (end <= start) {
    const message = 'The end date must be on or after the start date.';
    throw httpError(400, 'VALIDATION_ERROR', message, { to: [message] });
  }
  if (end - start > MAX_DAYS * DAY_MS) {
    throw httpError(400, 'VALIDATION_ERROR', 'Choose a date range of up to 92 days.', {
      to: ['Choose an end date on or after the start date, up to 92 days later.'],
    });
  }
  const sessions = await prisma.session.findMany({
    where: { doctorId, isActive: true, startsAt: { gte: start, lt: end } },
    select: SESSION_SELECT,
    orderBy: [{ startsAt: 'asc' }, { id: 'asc' }],
  });
  const now = new Date();
  return {
    doctor: { id: doctor.id, fullName: doctor.user.fullName, isActive: doctor.isActive },
    clinics: doctor.clinics
      .map(({ clinic }) => clinic)
      .filter((c) => c.isActive)
      .map((c) => ({
        id: c.id,
        name: c.name,
        openingHours: c.openingHours.map((h) => ({
          weekday: h.weekday,
          isClosed: h.isClosed,
          opensAt: h.isClosed ? null : h.opensAt,
          closesAt: h.isClosed ? null : h.closesAt,
        })),
      }))
      .sort((a, b) => a.name.localeCompare(b.name)),
    from: fromDate,
    to: formatColomboDateTime(new Date(end.getTime() - DAY_MS)).slice(0, 10),
    sessions: sessions.map((s) => toView(s, now)),
  };
}

// GET /api/doctors/me/schedule?from&to (CC-107, UC-17): the doctor's own sessions with every
// slot marked, and the blocked periods (FR-AVL-06). No patient details are included.
async function ownSchedule(doctorId, range) {
  const view = await listSessions(doctorId, range);
  const start = parseColomboDateTime(view.from, '00:00');
  const end = new Date(parseColomboDateTime(view.to, '00:00').getTime() + DAY_MS);
  const [slots, blocks] = await Promise.all([
    prisma.timeSlot.findMany({
      where: { sessionId: { in: view.sessions.map((s) => s.id) } },
      select: {
        sessionId: true,
        startsAt: true,
        endsAt: true,
        isActive: true,
        activeAllocation: { select: { id: true } },
      },
      orderBy: { startsAt: 'asc' },
    }),
    prisma.availabilityBlock.findMany({
      where: { doctorId, startsAt: { lt: end }, endsAt: { gt: start } },
      select: {
        id: true,
        clinicId: true,
        startsAt: true,
        endsAt: true,
        reason: true,
        clinic: { select: { name: true } },
      },
      orderBy: { startsAt: 'asc' },
    }),
  ]);
  const time = (date) => formatColomboDateTime(date).slice(11);

  return {
    ...view,
    sessions: view.sessions.map((s) => ({
      ...s,
      slots: slots
        .filter((t) => t.sessionId === s.id)
        .map((t) => {
          const blocked = blocks.some(
            (b) =>
              (b.clinicId === null || b.clinicId === s.clinic.id) &&
              b.startsAt < t.endsAt &&
              b.endsAt > t.startsAt,
          );
          const state = t.activeAllocation
            ? 'booked'
            : t.isActive
              ? 'free'
              : blocked
                ? 'blocked'
                : null; // switched off by an earlier change: no longer part of the session
          return { startTime: time(t.startsAt), endTime: time(t.endsAt), state };
        })
        .filter((t) => t.state !== null),
    })),
    blocks: blocks.map((b) => ({
      id: b.id,
      clinic: b.clinic?.name ?? null,
      date: formatColomboDateTime(b.startsAt).slice(0, 10),
      startTime: time(b.startsAt),
      endTime: time(b.endsAt),
      reason: b.reason,
    })),
  };
}

// Every rule a new or changed session must meet, checked inside the transaction.
// Returns the session times and its clinic's opening hours.
async function checkSession(tx, doctorId, input, ignoreSessionId) {
  const doctor = await loadDoctor(tx, doctorId);
  if (!doctor.isActive) {
    throw httpError(
      409,
      'DOCTOR_INACTIVE',
      'This doctor is deactivated, so no sessions can be added.',
    );
  }
  // Only the doctor's own ACTIVE clinics (FR-ADM-16, UC-44 2a).
  const clinic = doctor.clinics.map((c) => c.clinic).find((c) => c.id === input.clinicId);
  if (!clinic || !clinic.isActive) {
    throw httpError(400, 'VALIDATION_ERROR', "Choose one of the doctor's active clinics.", {
      clinicId: ["Choose one of the doctor's active clinics."],
    });
  }

  let startsAt;
  let endsAt;
  try {
    startsAt = parseColomboDateTime(input.date, input.startTime);
    endsAt = parseColomboDateTime(input.date, input.endTime);
  } catch {
    throw httpError(400, 'VALIDATION_ERROR', 'Enter a real date.', {
      date: ['Enter a real date.'],
    });
  }
  if (startsAt <= new Date()) {
    throw httpError(400, 'VALIDATION_ERROR', 'A session must start in the future.', {
      date: ['A session must start in the future.'],
    });
  }

  const session = { doctorId, clinicId: clinic.id, startsAt, endsAt, slotLength: input.slotLength };
  const weekday = getColomboWeekday(startsAt);
  const hours = clinic.openingHours.find((h) => h.weekday === weekday);
  const problems = validateSessionRules(session, hours);
  if (problems.length) {
    // UC-44 7b: show the clinic's opening hours for that day.
    const open = !hours
      ? 'no opening hours are set'
      : hours.isClosed
        ? 'the clinic is closed'
        : `the clinic is open ${hours.opensAt}-${hours.closesAt}`;
    throw httpError(
      400,
      'INVALID_SESSION',
      `${problems.join(' ')} On ${DAY_NAMES[weekday]}s ${open}.`,
      { startTime: problems },
    );
  }

  // FR-ADM-17: no overlap with another active session of this doctor, at any clinic.
  const clash = await tx.session.findFirst({
    where: {
      doctorId,
      isActive: true,
      startsAt: { lt: endsAt },
      endsAt: { gt: startsAt },
      ...(ignoreSessionId ? { id: { not: ignoreSessionId } } : {}),
    },
    select: { startsAt: true, endsAt: true, clinic: { select: { name: true } } },
  });
  if (clash) {
    const message = `This clashes with the doctor's session at ${clash.clinic.name} on ${describe(
      clash.startsAt,
      clash.endsAt,
    )}.`;
    throw httpError(409, 'SESSION_OVERLAP', message, { startTime: [message] });
  }
  return session;
}

// Slots inside one of the doctor's blocked periods (leave, training; CC-35) are created
// inactive, so a new session never makes a blocked time bookable.
async function blockedTimes(tx, session) {
  const blocks = await tx.availabilityBlock.findMany({
    where: {
      doctorId: session.doctorId,
      startsAt: { lt: session.endsAt },
      endsAt: { gt: session.startsAt },
      OR: [{ clinicId: null }, { clinicId: session.clinicId }],
    },
    select: { startsAt: true, endsAt: true },
  });
  return (slot) => blocks.some((b) => b.startsAt < slot.endsAt && b.endsAt > slot.startsAt);
}

async function createWithSlots(tx, session) {
  const blocked = await blockedTimes(tx, session);
  const created = await tx.session.create({
    data: { ...session, isActive: true },
    select: { id: true },
  });
  await tx.timeSlot.createMany({
    data: generateTimeSlots(session).map((slot) => ({
      sessionId: created.id,
      startsAt: slot.startsAt,
      endsAt: slot.endsAt,
      isActive: !blocked(slot),
    })),
  });
  return created.id;
}

async function viewOf(id) {
  const s = await prisma.session.findUnique({ where: { id }, select: SESSION_SELECT });
  return toView(s);
}

// POST /api/admin/sessions (UC-44 main flow)
async function createSession({ doctorId, ...input }, { actor, ip }) {
  const id = await prisma.$transaction(async (tx) => {
    // Lock the doctor row so two sessions saved at the same moment cannot both pass the
    // overlap check.
    await tx.$queryRaw`SELECT id FROM \`Doctor\` WHERE id = ${doctorId} FOR UPDATE`;
    const session = await checkSession(tx, doctorId, input);
    const newId = await createWithSlots(tx, session);
    await auditRow(tx, 'SESSION_CREATED', { actor, ip }, newId);
    return newId;
  });
  return viewOf(id);
}

// Locks the session's slots, then finds the booked ones. Locking first means a booking
// being saved at the same moment either finishes before this reads (and is seen), or
// waits until this change is saved.
async function bookedSlots(tx, sessionId) {
  await tx.$queryRaw`SELECT id FROM \`TimeSlot\` WHERE sessionId = ${sessionId} FOR UPDATE`;
  return tx.timeSlot.findMany({
    where: { sessionId, activeAllocation: { isNot: null } },
    select: {
      id: true,
      startsAt: true,
      endsAt: true,
      activeAllocation: {
        select: { appointment: { select: { id: true, reference: true, status: true } } },
      },
    },
    orderBy: { startsAt: 'asc' },
  });
}

function bookedSlotsAffected(slots, forDoctor = false) {
  const list = slots.map((s) => ({
    timeSlotId: s.id,
    startsAt: s.startsAt,
    endsAt: s.endsAt,
    appointment: s.activeAllocation.appointment,
  }));
  // A Pending hold is a patient on the booking summary right now (CC-3 FR-STAT-02). It
  // cannot be reassigned or cancelled here; it is confirmed or expires within 10 minutes.
  if (list.every((a) => a.appointment.status === 'Pending')) {
    return httpError(
      409,
      'SLOT_BEING_BOOKED',
      'A patient is booking one of these time slots right now. Try again in about 10 minutes.',
    );
  }
  const err = httpError(
    409,
    'BOOKED_SLOTS_AFFECTED',
    // A doctor cannot reassign or cancel appointments, so the clinic handles them (CC-3 FR-AVL-04).
    forDoctor
      ? `This change would remove ${list.length} booked appointment(s). Please contact the clinic, which will handle them before you save again.`
      : `This change would remove ${list.length} booked appointment(s). Reassign or cancel each one first, then save again.`,
  );
  err.details = { affectedAppointments: list, affectedAppointmentCount: list.length };
  return err;
}

// With expectedDoctorId (doctor self-service), the session must be that doctor's own. This is
// checked before any other rule, so another doctor's session always looks like a missing one.
async function loadSessionForChange(tx, sessionId, expectedDoctorId) {
  await tx.$queryRaw`SELECT id FROM \`Session\` WHERE id = ${sessionId} FOR UPDATE`;
  const s = await tx.session.findUnique({
    where: { id: sessionId },
    select: {
      id: true,
      doctorId: true,
      clinicId: true,
      startsAt: true,
      endsAt: true,
      slotLength: true,
      isActive: true,
    },
  });
  if (!s || !s.isActive) throw sessionNotFound();
  if (expectedDoctorId !== undefined && s.doctorId !== expectedDoctorId) throw sessionNotFound();
  if (s.startsAt <= new Date()) {
    throw httpError(
      409,
      'SESSION_STARTED',
      'A session that has already started cannot be changed.',
    );
  }
  return s;
}

// PATCH /api/admin/sessions/:id (UC-44 step 3 "Edit")
//
// If the clinic and slot length stay the same, the session keeps its id and only the
// slots outside the new times go; slots that stay keep their bookings. Otherwise every
// slot changes, so the old session ends and a new one is created. Either way, a booked
// slot that would disappear stops the change (FR-ADM-19).
async function updateSession(sessionId, input, { actor, ip, expectedDoctorId }) {
  const id = await prisma.$transaction(async (tx) => {
    const old = await loadSessionForChange(tx, sessionId, expectedDoctorId);
    await tx.$queryRaw`SELECT id FROM \`Doctor\` WHERE id = ${old.doctorId} FOR UPDATE`;
    const session = await checkSession(tx, old.doctorId, input, old.id);
    const newSlots = generateTimeSlots(session);
    const sameShape = session.clinicId === old.clinicId && session.slotLength === old.slotLength;
    const kept = new Set(sameShape ? newSlots.map((s) => s.startsAt.getTime()) : []);

    const booked = await bookedSlots(tx, old.id);
    const lost = booked.filter((s) => !kept.has(s.startsAt.getTime()));
    if (lost.length) throw bookedSlotsAffected(lost, expectedDoctorId !== undefined);

    let resultId = old.id;
    if (sameShape) {
      await tx.session.update({
        where: { id: old.id },
        data: { startsAt: session.startsAt, endsAt: session.endsAt },
      });
      const existing = await tx.timeSlot.findMany({
        where: { sessionId: old.id },
        select: { id: true, startsAt: true, endsAt: true, isActive: true },
      });
      const blocked = await blockedTimes(tx, session);
      // Slots outside the new times can no longer be booked (none of them is booked).
      const outside = existing.filter((t) => !kept.has(t.startsAt.getTime()) && t.isActive);
      if (outside.length) {
        await tx.timeSlot.updateMany({
          where: { id: { in: outside.map((t) => t.id) } },
          data: { isActive: false },
        });
      }
      // A slot that was switched off by an earlier change comes back, unless it is blocked.
      const back = existing.filter(
        (t) => kept.has(t.startsAt.getTime()) && !t.isActive && !blocked(t),
      );
      if (back.length) {
        await tx.timeSlot.updateMany({
          where: { id: { in: back.map((t) => t.id) } },
          data: { isActive: true },
        });
      }
      const have = new Set(existing.map((t) => t.startsAt.getTime()));
      const added = newSlots.filter((t) => !have.has(t.startsAt.getTime()));
      if (added.length) {
        await tx.timeSlot.createMany({
          data: added.map((t) => ({
            sessionId: old.id,
            startsAt: t.startsAt,
            endsAt: t.endsAt,
            isActive: !blocked(t),
          })),
        });
      }
    } else {
      await tx.timeSlot.updateMany({ where: { sessionId: old.id }, data: { isActive: false } });
      await tx.session.update({ where: { id: old.id }, data: { isActive: false } });
      resultId = await createWithSlots(tx, session);
    }
    await auditRow(tx, 'SESSION_UPDATED', { actor, ip }, resultId);
    return resultId;
  }, FRESH_READS);
  return viewOf(id);
}

// POST /api/admin/sessions/:id/remove (UC-44 3a). The session ends; it is not deleted.
async function removeSession(sessionId, { actor, ip }) {
  await prisma.$transaction(async (tx) => {
    const old = await loadSessionForChange(tx, sessionId);
    const booked = await bookedSlots(tx, old.id);
    if (booked.length) throw bookedSlotsAffected(booked);
    await tx.timeSlot.updateMany({ where: { sessionId: old.id }, data: { isActive: false } });
    await tx.session.update({ where: { id: old.id }, data: { isActive: false } });
    await auditRow(tx, 'SESSION_REMOVED', { actor, ip }, old.id);
  }, FRESH_READS);
  return { message: 'Session removed. Its time slots can no longer be booked.' };
}

// GET /api/admin/sessions/:id/affected-appointments?appointmentIds=... (UC-40 step 1 for
// UC-44 8a). Without appointmentIds: every future appointment in the session.
async function affectedAppointments(sessionId, { appointmentIds }) {
  const s = await prisma.session.findUnique({ where: { id: sessionId }, select: { id: true } });
  if (!s) throw sessionNotFound();
  return affected.listAffected({ sessionId, appointmentIds });
}

module.exports = {
  listSessions,
  ownSchedule,
  createSession,
  updateSession,
  removeSession,
  affectedAppointments,
  describe,
};
