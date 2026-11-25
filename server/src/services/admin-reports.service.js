// Administrator reports (CC-56, UC-45; CC-6 FR-RPT-01 to 10; CC-9 PRV-05; CC-75 12.1).
//
// Privacy (FR-RPT-09, PRV-05, CC-30 section 6): every figure comes from an AGGREGATED
// query (COUNT ... GROUP BY) run by the database. No query here selects a patient's name,
// email, phone, NIC/passport, address or reason for visit, and no appointment rows are
// sent to the API; only counts per day, status, clinic, doctor or service. Doctor, clinic
// and service names may be shown, because they are public (FR-RPT-09).
//
// Definitions, written once and used by every report (CC-75 12.1):
// - The period is the APPOINTMENT date (its time slot's start, Sri Lanka time), not the
//   date it was booked or cancelled, so the same period always gives the same figures
//   (FR-RPT-05).
// - "Booked" = the appointment reached Confirmed (confirmedAt is set), whatever its status
//   is now. Expired Pending holds never reached Confirmed, so they are not counted. A
//   rescheduled appointment keeps its row and reference, so it counts once (FR-RPT-05).
// - Cancellation rate = cancelled / booked x 100, to one decimal place (FR-RPT-05).
//   "By patient" = cancelled by the patient; "by clinic" = by a doctor, receptionist or
//   administrator (including deactivations, FR-ADM-08).
const { Prisma } = require('@prisma/client');

const prisma = require('../lib/prisma');
const { httpError } = require('../lib/http-error');
const {
  COLOMBO_OFFSET_MINUTES,
  formatColomboDate,
  parseColomboDateTime,
} = require('../utils/colombo-time');

const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_DAYS = 366; // the same limit as the schema: at most one year
const rangeError = (message) =>
  httpError(400, 'VALIDATION_ERROR', 'Check the report filters.', { to: [message] });
const STATUSES = ['Confirmed', 'Rescheduled', 'Cancelled', 'Completed']; // FR-RPT-04, no Pending
const CLINIC_SOURCES = ['DOCTOR', 'RECEPTIONIST', 'ADMIN'];

const REPORTS = [
  { type: 'appointments', name: 'Appointment activity' },
  { type: 'cancellations', name: 'Cancellations' },
  { type: 'clinics', name: 'Clinic activity' },
  { type: 'services', name: 'Service demand' },
  { type: 'users', name: 'User activity' },
];

// GET /api/admin/reports (FR-RPT-01)
function listReports() {
  return REPORTS;
}

// ---------------------------------------------------------------- periods and grouping

// FR-RPT-02: the default is the last 30 days, ending today (Sri Lanka date).
// The range is checked HERE, after the defaults are filled in, so sending only one date
// cannot ask for more than a year (the schema can only check when both are sent).
function period({ from, to }) {
  const today = formatColomboDate(new Date());
  const end = to || today;
  const start =
    from || formatColomboDate(new Date(parseColomboDateTime(end, '00:00').getTime() - 29 * DAY_MS));
  const days = (Date.parse(`${end}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`)) / DAY_MS;
  if (days < 0) {
    throw rangeError('The end date must be on or after the start date.');
  }
  if (days >= MAX_DAYS) {
    throw rangeError('Choose a period of up to one year.');
  }
  return {
    from: start,
    to: end,
    startsAt: parseColomboDateTime(start, '00:00'),
    endsBefore: new Date(parseColomboDateTime(end, '00:00').getTime() + DAY_MS),
  };
}

// The Monday of a YYYY-MM-DD date's week.
function mondayOf(date) {
  const d = new Date(`${date}T00:00:00Z`);
  const back = (d.getUTCDay() + 6) % 7;
  return new Date(d.getTime() - back * DAY_MS).toISOString().slice(0, 10);
}

// The bucket a day falls in: the day itself, its week's Monday or its month (FR-RPT-03).
function bucketOf(date, groupBy) {
  if (groupBy === 'week') return mondayOf(date);
  if (groupBy === 'month') return date.slice(0, 7);
  return date;
}

// Every bucket in the period, in order, so days with nothing still appear as 0.
function bucketsIn({ from, to }, groupBy) {
  const keys = [];
  for (let t = new Date(`${from}T00:00:00Z`).getTime(); ; t += DAY_MS) {
    const day = new Date(t).toISOString().slice(0, 10);
    if (day > to) break;
    const key = bucketOf(day, groupBy);
    if (keys[keys.length - 1] !== key) keys.push(key);
  }
  return keys;
}

// Adds daily counts into the buckets: rows are { day, value }.
function trend(rows, p, groupBy, valueOf = (r) => r.n) {
  const totals = new Map(bucketsIn(p, groupBy).map((k) => [k, 0]));
  for (const row of rows) {
    const key = bucketOf(row.day, groupBy);
    if (totals.has(key)) totals.set(key, totals.get(key) + valueOf(row));
  }
  return [...totals].map(([label, value]) => ({ label, value }));
}

const rate = (part, whole) => (whole > 0 ? Math.round((part / whole) * 1000) / 10 : null);
const num = (v) => Number(v ?? 0); // COUNT(*) comes back as a BigInt
const ymd = (d) => (d instanceof Date ? d.toISOString().slice(0, 10) : String(d).slice(0, 10));

// ---------------------------------------------------------------- aggregated queries

// The Sri Lanka calendar date of a UTC column, as SQL. The offset is a fixed number from
// the code, written into the SQL (not a parameter) so MySQL sees the same expression in
// SELECT and GROUP BY. Column names passed to Prisma.raw in this file are fixed strings
// from the code, never anything from the request.
const OFFSET = Prisma.raw(String(Number(COLOMBO_OFFSET_MINUTES)));
const localDay = (column) =>
  Prisma.sql`DATE(DATE_ADD(${Prisma.raw(column)}, INTERVAL ${OFFSET} MINUTE))`;
const LOCAL_DAY = localDay('t.startsAt');

// Booked appointments in the period (and clinic), counted by the columns in `groupBy`.
// Only counts leave the database.
async function bookedCounts(p, clinicId, groupBy) {
  const clinic = clinicId ? Prisma.sql`AND s.clinicId = ${clinicId}` : Prisma.empty;
  const rows = await prisma.$queryRaw`
    SELECT ${groupBy}, a.status AS status, a.cancellationSource AS source, COUNT(*) AS n
    FROM \`Appointment\` a
    JOIN \`TimeSlot\` t ON t.id = a.timeSlotId
    JOIN \`Session\` s ON s.id = t.sessionId
    WHERE a.confirmedAt IS NOT NULL
      AND t.startsAt >= ${p.startsAt} AND t.startsAt < ${p.endsBefore}
      ${clinic}
    GROUP BY 1, a.status, a.cancellationSource`;
  return rows.map((r) => ({ ...r, n: num(r.n) }));
}

const byDay = (p, clinicId) =>
  bookedCounts(p, clinicId, Prisma.sql`${LOCAL_DAY} AS day`).then((rows) =>
    rows.map((r) => ({ ...r, day: ymd(r.day) })),
  );
const byKey = (p, clinicId, column) =>
  bookedCounts(p, clinicId, Prisma.sql`${Prisma.raw(column)} AS k`).then((rows) =>
    rows.map((r) => ({ ...r, k: num(r.k) })),
  );

// Totals per key (clinic, doctor or service): booked, and each status.
function tally(rows) {
  const out = new Map();
  for (const r of rows) {
    const t = out.get(r.k) || {
      booked: 0,
      Confirmed: 0,
      Rescheduled: 0,
      Cancelled: 0,
      Completed: 0,
    };
    t.booked += r.n;
    t[r.status] = (t[r.status] || 0) + r.n;
    out.set(r.k, t);
  }
  return out;
}

const statusTotals = (rows) =>
  Object.fromEntries(
    STATUSES.map((s) => [s, rows.filter((r) => r.status === s).reduce((n, r) => n + r.n, 0)]),
  );

// ---------------------------------------------------------------- the five reports

// FR-RPT-04: by status, by clinic and by doctor, with the trend of booked appointments.
async function appointments(p, { clinicId, groupBy }) {
  const [days, clinics, doctors] = await Promise.all([
    byDay(p, clinicId),
    byKey(p, clinicId, 's.clinicId'),
    byKey(p, clinicId, 's.doctorId'),
  ]);
  const booked = days.reduce((n, r) => n + r.n, 0);
  const clinicNames = await names('clinic', [...tally(clinics).keys()]);
  const doctorNames = await names('doctor', [...tally(doctors).keys()]);
  const rowsOf = (rows, nameOf) =>
    [...tally(rows)]
      .map(([id, t]) => ({ id, name: nameOf.get(id) || `#${id}`, ...t }))
      .sort((a, b) => b.booked - a.booked || a.name.localeCompare(b.name));
  return {
    empty: booked === 0,
    totals: { booked, ...statusTotals(days) },
    byClinic: rowsOf(clinics, clinicNames),
    byDoctor: rowsOf(doctors, doctorNames),
    trend: trend(days, p, groupBy),
  };
}

// FR-RPT-05: count and rate, split by who cancelled.
async function cancellations(p, { clinicId, groupBy }) {
  const days = await byDay(p, clinicId);
  const booked = days.reduce((n, r) => n + r.n, 0);
  const cancelled = days.filter((r) => r.status === 'Cancelled');
  const count = (rows) => rows.reduce((n, r) => n + r.n, 0);
  const byPatient = count(cancelled.filter((r) => r.source === 'PATIENT'));
  const byClinic = count(cancelled.filter((r) => CLINIC_SOURCES.includes(r.source)));
  const total = count(cancelled);
  return {
    empty: booked === 0,
    totals: {
      booked,
      cancelled: total,
      rate: rate(total, booked),
      byPatient: { count: byPatient, rate: rate(byPatient, booked) },
      byClinic: { count: byClinic, rate: rate(byClinic, booked) },
    },
    trend: trend(cancelled, p, groupBy),
  };
}

// FR-RPT-06: every active clinic side by side, even with zero; the rows add up to the
// totals.
async function clinicActivity(p, { clinicId, groupBy }) {
  const [rows, days, active] = await Promise.all([
    byKey(p, clinicId, 's.clinicId'),
    byDay(p, clinicId),
    prisma.clinic.findMany({
      where: clinicId ? { id: clinicId } : { isActive: true },
      select: { id: true, name: true },
    }),
  ]);
  const totals = tally(rows);
  const list = new Map(active.map((c) => [c.id, c.name]));
  // A clinic deactivated since still shows if it had appointments in the period.
  for (const [id, name] of await names('clinic', [...totals.keys()])) list.set(id, name);
  const clinics = [...list]
    .map(([id, name]) => {
      const t = totals.get(id) || { booked: 0, Cancelled: 0, Completed: 0 };
      return { id, name, booked: t.booked, cancelled: t.Cancelled, completed: t.Completed };
    })
    .sort((a, b) => b.booked - a.booked || a.name.localeCompare(b.name));
  const sum = (key) => clinics.reduce((n, c) => n + c[key], 0);
  return {
    empty: sum('booked') === 0,
    totals: { booked: sum('booked'), cancelled: sum('cancelled'), completed: sum('completed') },
    clinics,
    trend: trend(days, p, groupBy),
  };
}

// FR-RPT-07: booked appointments per service and per specialisation, completed shown
// separately, highest demand first. The counts match the appointment activity report.
async function serviceDemand(p, { clinicId, groupBy }) {
  const [rows, days] = await Promise.all([byKey(p, clinicId, 'a.serviceId'), byDay(p, clinicId)]);
  const totals = tally(rows);
  const services = await prisma.service.findMany({
    where: { id: { in: [...totals.keys()] } },
    select: { id: true, name: true, specialisation: { select: { id: true, name: true } } },
  });
  const list = services
    .map((s) => ({
      id: s.id,
      name: s.name,
      specialisation: s.specialisation.name,
      booked: totals.get(s.id).booked,
      completed: totals.get(s.id).Completed,
    }))
    .sort((a, b) => b.booked - a.booked || a.name.localeCompare(b.name));
  const bySpec = new Map();
  for (const s of list) {
    const t = bySpec.get(s.specialisation) || { name: s.specialisation, booked: 0, completed: 0 };
    t.booked += s.booked;
    t.completed += s.completed;
    bySpec.set(s.specialisation, t);
  }
  const booked = list.reduce((n, s) => n + s.booked, 0);
  return {
    empty: booked === 0,
    totals: { booked, completed: list.reduce((n, s) => n + s.completed, 0) },
    services: list,
    specialisations: [...bySpec.values()].sort((a, b) => b.booked - a.booked),
    trend: trend(days, p, groupBy),
  };
}

// FR-RPT-08: new patient registrations, active users by role, logins and failed logins.
// Totals only, from the user table and the audit log (CC-9 SEC-LOG). Accounts are not
// tied to one clinic, so the clinic filter does not apply to this report.
async function userActivity(p, { groupBy }) {
  const [registrations, logins, roles] = await Promise.all([
    prisma.$queryRaw`
      SELECT ${localDay('u.createdAt')} AS day, COUNT(*) AS n
      FROM \`User\` u JOIN \`Role\` r ON r.id = u.roleId
      WHERE r.code = 'PATIENT' AND u.createdAt >= ${p.startsAt} AND u.createdAt < ${p.endsBefore}
      GROUP BY 1`,
    prisma.$queryRaw`
      SELECT ${localDay('l.createdAt')} AS day, l.action AS action, COUNT(*) AS n
      FROM \`AuditLog\` l
      WHERE l.action IN ('LOGIN_SUCCESS', 'LOGIN_FAILED')
        AND l.createdAt >= ${p.startsAt} AND l.createdAt < ${p.endsBefore}
      GROUP BY 1, l.action`,
    prisma.$queryRaw`
      SELECT r.code AS role, COUNT(u.id) AS n
      FROM \`Role\` r LEFT JOIN \`User\` u ON u.roleId = r.id AND u.isActive = TRUE
      GROUP BY r.code`,
  ]);
  const reg = registrations.map((r) => ({ day: ymd(r.day), n: num(r.n) }));
  const log = logins.map((r) => ({ day: ymd(r.day), action: r.action, n: num(r.n) }));
  const sum = (rows) => rows.reduce((n, r) => n + r.n, 0);
  const ok = log.filter((r) => r.action === 'LOGIN_SUCCESS');
  const failed = log.filter((r) => r.action === 'LOGIN_FAILED');
  const totals = {
    newPatients: sum(reg),
    logins: sum(ok),
    failedLogins: sum(failed),
  };
  const series = (rows) => trend(rows, p, groupBy).map((x) => x.value);
  const labels = bucketsIn(p, groupBy);
  const regSeries = series(reg);
  const okSeries = series(ok);
  const failedSeries = series(failed);
  return {
    empty: totals.newPatients + totals.logins + totals.failedLogins === 0,
    clinicFilterApplies: false,
    totals,
    // A count of accounts active NOW (not for the period): accounts have no history table.
    activeUsersByRole: Object.fromEntries(roles.map((r) => [r.role, num(r.n)])),
    trend: labels.map((label, i) => ({
      label,
      newPatients: regSeries[i],
      logins: okSeries[i],
      failedLogins: failedSeries[i],
    })),
  };
}

// Doctor or clinic names by ID (public names, FR-RPT-09).
async function names(kind, ids) {
  if (!ids.length) return new Map();
  if (kind === 'clinic') {
    const rows = await prisma.clinic.findMany({
      where: { id: { in: ids } },
      select: { id: true, name: true },
    });
    return new Map(rows.map((c) => [c.id, c.name]));
  }
  const rows = await prisma.doctor.findMany({
    where: { id: { in: ids } },
    select: { id: true, user: { select: { fullName: true } } },
  });
  return new Map(rows.map((d) => [d.id, `Dr ${d.user.fullName}`]));
}

const BUILDERS = {
  appointments,
  cancellations,
  clinics: clinicActivity,
  services: serviceDemand,
  users: userActivity,
};

// GET /api/admin/reports/:type (FR-RPT-01 to 10)
async function generate(type, filters) {
  const p = period(filters);
  const groupBy = filters.groupBy || 'day';
  const report = await BUILDERS[type](p, { clinicId: filters.clinicId, groupBy });
  return {
    type,
    name: REPORTS.find((r) => r.type === type).name,
    from: p.from,
    to: p.to,
    clinicId: filters.clinicId ?? null,
    groupBy,
    generatedAt: new Date(),
    ...report,
  };
}

module.exports = {
  REPORTS,
  listReports,
  generate,
  // for the tests
  period,
  bucketsIn,
  trend,
  rate,
};
