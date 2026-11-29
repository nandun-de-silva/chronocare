// Clinic management by the administrator (CC-55, UC-42; CC-6 FR-ADM-13 to 15; CC-75 11.4).
//
// Rules used everywhere in this file:
// - Every change and its audit row are saved in ONE transaction.
// - A clinic is deactivated only when no future appointment at it remains (FR-ADM-15 via
//   FR-ADM-08). The administrator reassigns each one to a doctor at ANOTHER clinic, or
//   cancels it, on the Affected appointments screen (UC-40) first.
// - Deactivating ends the clinic's FUTURE sessions (their free slots can no longer be
//   booked). Past sessions, appointments, doctor-clinic links and receptionist assignments
//   are kept for history and reports; doctors stay linked to their other clinics.
// - Nothing is deleted (CC-6 A7).
const prisma = require('../lib/prisma');
const { httpError } = require('../lib/http-error');
const affected = require('./affected-appointments.service');
const { HOLD_MINUTES } = require('./booking.service');
const { validateSessionRules } = require('../utils/availability-rules');
const { getColomboWeekday } = require('../utils/colombo-time');
const { literal } = require('../utils/like');

const notFound = () => httpError(404, 'NOT_FOUND', 'Clinic not found.');
const nameTaken = () =>
  httpError(409, 'NAME_TAKEN', 'A clinic with this name already exists.', {
    name: ['A clinic with this name already exists.'],
  });

const CLINIC_SELECT = {
  id: true,
  name: true,
  address: true,
  city: true,
  phoneNumber: true,
  email: true,
  isActive: true,
  createdAt: true,
  openingHours: {
    select: { weekday: true, opensAt: true, closesAt: true, isClosed: true },
    orderBy: { weekday: 'asc' },
  },
  doctors: {
    select: {
      doctor: { select: { id: true, isActive: true, user: { select: { fullName: true } } } },
    },
  },
};

// Closed days are stored as 00:00-00:00 with isClosed, because the columns are required.
const hoursRow = (day) =>
  day.isClosed
    ? { weekday: day.weekday, isClosed: true, opensAt: '00:00', closesAt: '00:00' }
    : { weekday: day.weekday, isClosed: false, opensAt: day.opensAt, closesAt: day.closesAt };

function toView(c) {
  return {
    id: c.id,
    name: c.name,
    address: c.address,
    city: c.city,
    phoneNumber: c.phoneNumber,
    email: c.email,
    status: c.isActive ? 'ACTIVE' : 'DEACTIVATED',
    openingHours: c.openingHours.map((h) => ({
      weekday: h.weekday,
      isClosed: h.isClosed,
      opensAt: h.isClosed ? null : h.opensAt,
      closesAt: h.isClosed ? null : h.closesAt,
    })),
    doctors: c.doctors
      .filter(({ doctor }) => doctor.isActive)
      .map(({ doctor }) => ({ id: doctor.id, fullName: doctor.user.fullName }))
      .sort((a, b) => a.fullName.localeCompare(b.fullName)),
    createdAt: c.createdAt,
  };
}

function auditRow(tx, action, { actor, ip }, clinicId) {
  return tx.auditLog.create({
    data: {
      userId: actor.userId,
      action,
      recordType: 'Clinic',
      recordId: String(clinicId),
      ipAddress: ip || null,
    },
  });
}

async function loadClinic(db, id) {
  const clinic = await db.clinic.findUnique({ where: { id }, select: CLINIC_SELECT });
  if (!clinic) throw notFound();
  return clinic;
}

// GET /api/admin/clinics (FR-ADM-14: all clinics, filtered by status). The user form
// (CC-40) asks for ?status=ACTIVE and uses only id and name.
async function listClinics({ search, status }) {
  const where = { AND: [] };
  if (search)
    where.AND.push({
      OR: [{ name: { contains: literal(search) } }, { city: { contains: literal(search) } }],
    });
  if (status) where.AND.push({ isActive: status === 'ACTIVE' });
  const clinics = await prisma.clinic.findMany({
    where,
    select: {
      id: true,
      name: true,
      city: true,
      phoneNumber: true,
      email: true,
      isActive: true,
      _count: { select: { doctors: { where: { doctor: { isActive: true } } } } },
    },
    orderBy: [{ name: 'asc' }, { id: 'asc' }],
  });
  return clinics.map((c) => ({
    id: c.id,
    name: c.name,
    city: c.city,
    phoneNumber: c.phoneNumber,
    email: c.email,
    status: c.isActive ? 'ACTIVE' : 'DEACTIVATED',
    doctorCount: c._count.doctors,
  }));
}

// Future active sessions at this clinic that the opening hours no longer cover. They are
// not changed automatically: the page tells the administrator to review them (UC-44).
async function sessionsOutsideHours(id, openingHours) {
  const sessions = await prisma.session.findMany({
    where: { clinicId: id, isActive: true, startsAt: { gt: new Date() } },
    select: { startsAt: true, endsAt: true, slotLength: true },
  });
  const byDay = new Map(openingHours.map((h) => [h.weekday, h]));
  return sessions.filter((s) => {
    return validateSessionRules(s, byDay.get(getColomboWeekday(s.startsAt))).length > 0;
  }).length;
}

// GET /api/admin/clinics/:id
async function getClinic(id) {
  const clinic = await loadClinic(prisma, id);
  const view = toView(clinic);
  view.futureAppointments = await affected.countFuture(prisma, { clinicId: id });
  view.sessionsOutsideHours = await sessionsOutsideHours(id, clinic.openingHours);
  return view;
}

// POST /api/admin/clinics (FR-ADM-13, UC-42 main flow)
async function createClinic({ openingHours, ...details }, { actor, ip }) {
  let id;
  try {
    id = await prisma.$transaction(async (tx) => {
      const clinic = await tx.clinic.create({ data: details, select: { id: true } });
      await tx.clinicOpeningHour.createMany({
        data: openingHours.map((day) => ({ clinicId: clinic.id, ...hoursRow(day) })),
      });
      await auditRow(tx, 'CLINIC_CREATED', { actor, ip }, clinic.id);
      return clinic.id;
    });
  } catch (err) {
    if (err.code === 'P2002') throw nameTaken();
    throw err;
  }
  return getClinic(id);
}

// PATCH /api/admin/clinics/:id (FR-ADM-14). Search and doctor profiles read the clinic
// table directly, so the change shows there straight away.
async function updateClinic(id, { openingHours, ...details }, { actor, ip }) {
  await loadClinic(prisma, id);
  try {
    await prisma.$transaction(async (tx) => {
      if (Object.keys(details).length) await tx.clinic.update({ where: { id }, data: details });
      if (openingHours) {
        for (const day of openingHours) {
          await tx.clinicOpeningHour.upsert({
            where: { clinicId_weekday: { clinicId: id, weekday: day.weekday } },
            create: { clinicId: id, ...hoursRow(day) },
            update: hoursRow(day),
          });
        }
      }
      await auditRow(tx, 'CLINIC_UPDATED', { actor, ip }, id);
    });
  } catch (err) {
    if (err.code === 'P2002') throw nameTaken();
    throw err;
  }
  return getClinic(id);
}

// POST /api/admin/clinics/:id/deactivate (FR-ADM-15; UC-42 3a)
async function deactivateClinic(id, { actor, ip }) {
  const clinic = await loadClinic(prisma, id);
  if (!clinic.isActive) return getClinic(id);

  await prisma.$transaction(async (tx) => {
    // Lock the clinic row, THEN count again, so a NEW hold made at the same moment is
    // either found below or refused afterwards because the clinic is inactive (UC-42 3a.4a).
    await tx.$queryRaw`SELECT id FROM \`Clinic\` WHERE id = ${id} FOR UPDATE`;
    const remaining = await affected.countFuture(tx, { clinicId: id });
    if (remaining > 0) {
      throw httpError(
        409,
        'FUTURE_APPOINTMENTS',
        `"${clinic.name}" still has ${remaining} future appointment(s). Reassign or cancel each one first.`,
        { futureAppointments: [String(remaining)] },
      );
    }
    // A Pending hold is a patient on the booking summary at this clinic right now
    // (CC-3 FR-STAT-02). countFuture does not include it. Since CC-92 the confirmation
    // would be refused after this deactivation, but the patient would lose the slot at the
    // last step, so wait until each hold is confirmed (and then reassigned or cancelled)
    // or has expired.
    const now = new Date();
    const holds = await tx.appointment.count({
      where: {
        status: 'Pending',
        createdAt: { gt: new Date(now.getTime() - HOLD_MINUTES * 60 * 1000) },
        lastTimeSlot: { session: { clinicId: id } },
      },
    });
    if (holds > 0) {
      throw httpError(
        409,
        'SLOT_BEING_BOOKED',
        'A patient is booking at this clinic right now. Try again in about 10 minutes.',
      );
    }
    await tx.clinic.update({ where: { id }, data: { isActive: false } });
    // End the clinic's future sessions and their slots. Past sessions stay for history.
    const future = { clinicId: id, isActive: true, startsAt: { gt: now } };
    await tx.timeSlot.updateMany({
      where: { isActive: true, session: future },
      data: { isActive: false },
    });
    await tx.session.updateMany({ where: future, data: { isActive: false } });
    await tx.scheduleTemplate.updateMany({
      where: { clinicId: id, isActive: true },
      data: { isActive: false },
    });
    await auditRow(tx, 'CLINIC_DEACTIVATED', { actor, ip }, id);
  });
  return getClinic(id);
}

// POST /api/admin/clinics/:id/reactivate (UC-42 3b). Ended sessions are NOT brought back;
// the administrator adds new ones on the doctor's schedule (UC-44).
async function reactivateClinic(id, { actor, ip }) {
  const clinic = await loadClinic(prisma, id);
  if (clinic.isActive) return getClinic(id);
  await prisma.$transaction(async (tx) => {
    await tx.clinic.update({ where: { id }, data: { isActive: true } });
    await auditRow(tx, 'CLINIC_REACTIVATED', { actor, ip }, id);
  });
  return getClinic(id);
}

// GET /api/admin/clinics/:id/affected-appointments (UC-40 step 1)
async function affectedAppointments(id) {
  await loadClinic(prisma, id);
  return affected.listAffected({ clinicId: id });
}

module.exports = {
  listClinics,
  getClinic,
  createClinic,
  updateClinic,
  deactivateClinic,
  reactivateClinic,
  affectedAppointments,
};
