// The patient's dashboard and own appointments (CC-51, UC-11, UC-19; CC-5 FR-PDASH-01 to 10).
// Every query is filtered by the patientId and userId from the session (FR-RBAC-06), so a
// patient never sees another patient's data; another patient's appointment answers 404.
// Read only: nothing here changes data. Consultation notes are never returned (api.md 7.2).
const { httpError } = require('../lib/http-error');
const prisma = require('../lib/prisma');
const { CHANGE_CUTOFF_HOURS } = require('./appointment-change.service');

// Statuses that can still happen. Cancelled and Completed are always "previous".
const ACTIVE_STATUSES = ['Pending', 'Confirmed', 'Rescheduled'];
const DASHBOARD_LIMIT = 5;
const PAGE_SIZE = 10;
const NOTIFICATION_LIMIT = 5;

const APPOINTMENT_SELECT = {
  id: true,
  reference: true,
  status: true,
  serviceNameSnapshot: true,
  feeSnapshot: true,
  reason: true,
  cancelledAt: true,
  cancellationReason: true,
  consultationType: { select: { name: true } },
  lastTimeSlot: {
    select: {
      startsAt: true,
      endsAt: true,
      session: {
        select: {
          clinic: {
            select: { id: true, name: true, address: true, city: true, phoneNumber: true },
          },
          doctor: {
            select: {
              id: true,
              user: { select: { fullName: true } },
              specialisation: { select: { name: true } },
            },
          },
        },
      },
    },
  },
};

// Upcoming: still active and not started yet. Previous: everything else.
const upcomingWhere = (patientId, now) => ({
  patientId,
  status: { in: ACTIVE_STATUSES },
  lastTimeSlot: { is: { startsAt: { gt: now } } },
});
const previousWhere = (patientId, now) => ({
  patientId,
  OR: [
    { status: { notIn: ACTIVE_STATUSES } },
    { lastTimeSlot: { is: { startsAt: { lte: now } } } },
  ],
});

// The short form used in lists (FR-PDASH-04).
function toSummary(a) {
  const { session } = a.lastTimeSlot;
  return {
    id: a.id,
    reference: a.reference,
    status: a.status,
    startsAt: a.lastTimeSlot.startsAt,
    endsAt: a.lastTimeSlot.endsAt,
    doctor: {
      id: session.doctor.id,
      name: session.doctor.user.fullName,
      specialisation: session.doctor.specialisation?.name ?? null,
    },
    clinic: { id: session.clinic.id, name: session.clinic.name, city: session.clinic.city },
    consultationType: a.consultationType?.name ?? null,
    service: a.serviceNameSnapshot,
  };
}

// The full form for the details page (FR-PDASH-08, UC-19).
function toDetail(a, now) {
  const summary = toSummary(a);
  const { clinic } = a.lastTimeSlot.session;
  return {
    ...summary,
    clinic: { ...summary.clinic, address: clinic.address, phone: clinic.phoneNumber },
    fee: a.feeSnapshot === null ? null : Number(a.feeSnapshot),
    reason: a.reason,
    cancelledAt: a.cancelledAt,
    cancellationReason: a.cancellationReason,
    upcoming: ACTIVE_STATUSES.includes(a.status) && a.lastTimeSlot.startsAt > now,
    // CC-48: reschedule and cancel online until 2 hours before (FR-RSC-01, 04, 06).
    // Pending holds are not changed here: they end by themselves after 10 minutes.
    canChangeOnline:
      ['Confirmed', 'Rescheduled'].includes(a.status) &&
      a.lastTimeSlot.startsAt.getTime() - now.getTime() >= CHANGE_CUTOFF_HOURS * 60 * 60 * 1000,
  };
}

function patientIdOf(actor) {
  // requireRole('PATIENT') runs first, so this only fails if the patient row is missing.
  if (!actor?.patientId) throw httpError(404, 'NOT_FOUND', 'Patient profile not found.');
  return actor.patientId;
}

const ORDER_SOONEST = { lastTimeSlot: { startsAt: 'asc' } };
const ORDER_RECENT = { lastTimeSlot: { startsAt: 'desc' } };

// GET /api/patients/me/dashboard (FR-PDASH-01 to 07, 09, 10)
async function getDashboard(actor, now = new Date()) {
  const patientId = patientIdOf(actor);
  const [upcoming, upcomingTotal, previous, notifications, unread, services] = await Promise.all([
    prisma.appointment.findMany({
      where: upcomingWhere(patientId, now),
      orderBy: ORDER_SOONEST,
      take: DASHBOARD_LIMIT,
      select: APPOINTMENT_SELECT,
    }),
    prisma.appointment.count({ where: upcomingWhere(patientId, now) }),
    prisma.appointment.findMany({
      where: previousWhere(patientId, now),
      orderBy: ORDER_RECENT,
      take: DASHBOARD_LIMIT,
      select: APPOINTMENT_SELECT,
    }),
    // In-app notifications only; the EMAIL rows are the outbox for the mail job (CC-53).
    prisma.notification.findMany({
      where: { userId: actor.userId, channel: 'IN_APP' },
      orderBy: { createdAt: 'desc' },
      take: NOTIFICATION_LIMIT,
      select: { id: true, type: true, title: true, message: true, createdAt: true, readAt: true },
    }),
    prisma.notification.count({
      where: { userId: actor.userId, channel: 'IN_APP', readAt: null },
    }),
    prisma.service.findMany({
      where: { isActive: true },
      orderBy: { name: 'asc' },
      select: { id: true, name: true },
    }),
  ]);

  return {
    upcoming: upcoming.map(toSummary),
    upcomingTotal,
    previous: previous.map(toSummary),
    notifications: {
      unread,
      items: notifications.map((n) => ({ ...n, read: n.readAt !== null })),
    },
    services,
  };
}

// GET /api/patients/me/appointments?when=upcoming|previous&page=1
async function listAppointments(actor, { when, page }, now = new Date()) {
  const patientId = patientIdOf(actor);
  const upcoming = when === 'upcoming';
  const where = upcoming ? upcomingWhere(patientId, now) : previousWhere(patientId, now);
  const [rows, total] = await Promise.all([
    prisma.appointment.findMany({
      where,
      orderBy: upcoming ? ORDER_SOONEST : ORDER_RECENT,
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: APPOINTMENT_SELECT,
    }),
    prisma.appointment.count({ where }),
  ]);
  return { appointments: rows.map(toSummary), total, page, pageSize: PAGE_SIZE };
}

// GET /api/patients/me/appointments/:appointmentId (FR-PDASH-08, UC-19)
async function getAppointment(actor, appointmentId, now = new Date()) {
  const patientId = patientIdOf(actor);
  // The patientId is part of the query, so another patient's appointment is "not found".
  const row = await prisma.appointment.findFirst({
    where: { id: appointmentId, patientId },
    select: APPOINTMENT_SELECT,
  });
  if (!row) throw httpError(404, 'NOT_FOUND', 'Appointment not found.');
  return toDetail(row, now);
}

module.exports = {
  ACTIVE_STATUSES,
  PAGE_SIZE,
  getAppointment,
  getDashboard,
  listAppointments,
  previousWhere,
  upcomingWhere,
};
