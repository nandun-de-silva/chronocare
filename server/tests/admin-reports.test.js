// Administrator reports (CC-56, UC-45; CC-6 FR-RPT-01 to 10; CC-9 PRV-05).
// The database is a fake. Each aggregated query is answered by what its SQL groups by,
// and every query's SQL is checked for patient details (FR-RPT-09).
const request = require('supertest');
const jwt = require('jsonwebtoken');
const { Prisma } = require('@prisma/client');

jest.mock('../src/lib/prisma', () => ({
  userSession: { findUnique: jest.fn(), update: jest.fn(), updateMany: jest.fn() },
  clinic: { findMany: jest.fn() },
  doctor: { findMany: jest.fn() },
  service: { findMany: jest.fn() },
  auditLog: { create: jest.fn() },
  $queryRaw: jest.fn(),
}));
jest.mock('../src/lib/mailer', () => ({ sendMail: jest.fn() }));

const app = require('../src/app');
const prisma = require('../src/lib/prisma');
const { period, bucketsIn, rate } = require('../src/services/admin-reports.service');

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

const get = (path) => request(app).get(`/api${path}`).set('Cookie', cookie);

// The SQL text of each $queryRaw call (a tagged template).
const sqlOf = ([strings, ...values]) => Prisma.sql(strings, ...values).sql;
const sqlCalls = () => prisma.$queryRaw.mock.calls.map(sqlOf);

// Daily rows: { day, status, source, n }. Counts come back from MySQL as BigInt.
let dayRows = [];
let keyRows = { 's.clinicId': [], 's.doctorId': [], 'a.serviceId': [] };
let userRows = { registrations: [], logins: [], roles: [] };

function answer(call) {
  const sql = sqlOf(call);
  if (sql.includes('`Appointment`')) {
    const key = Object.keys(keyRows).find((k) => sql.includes(`${k} AS k`));
    if (key) return keyRows[key];
    return dayRows;
  }
  if (sql.includes('`AuditLog`')) return userRows.logins;
  if (sql.includes("r.code = 'PATIENT'")) return userRows.registrations;
  return userRows.roles;
}

const row = (day, status, n, source = null) => ({
  day: new Date(`${day}T00:00:00Z`),
  status,
  source,
  n: BigInt(n),
});

beforeEach(() => {
  jest.clearAllMocks();
  loggedInAs('ADMIN');
  dayRows = [];
  keyRows = { 's.clinicId': [], 's.doctorId': [], 'a.serviceId': [] };
  userRows = { registrations: [], logins: [], roles: [] };
  prisma.$queryRaw.mockImplementation(async (...call) => answer(call));
  prisma.clinic.findMany.mockResolvedValue([]);
  prisma.doctor.findMany.mockResolvedValue([]);
  prisma.service.findMany.mockResolvedValue([]);
});

describe('access and filters', () => {
  it.each(['PATIENT', 'DOCTOR', 'RECEPTIONIST'])(
    'TC-RBAC-09 %s gets 403 (FR-RBAC-09)',
    async (role) => {
      loggedInAs(role);
      expect((await get('/admin/reports')).status).toBe(403);
      expect((await get('/admin/reports/appointments')).status).toBe(403);
      expect(prisma.$queryRaw).not.toHaveBeenCalled();
    },
  );

  it('TC-RPT-01 lists the five report types (FR-RPT-01)', async () => {
    const res = await get('/admin/reports');
    expect(res.body.map((r) => r.type)).toEqual([
      'appointments',
      'cancellations',
      'clinics',
      'services',
      'users',
    ]);
  });

  it('answers 404 for an unknown report', async () => {
    expect((await get('/admin/reports/patients')).status).toBe(404);
  });

  it('TC-RPT-02 refuses an end date before the start date (FR-RPT-02, UC-45 6a)', async () => {
    const res = await get('/admin/reports/appointments?from=2026-11-10&to=2026-11-01');
    expect(res.status).toBe(400);
    expect(res.body.error.fields.to).toEqual(['The end date must be on or after the start date.']);
    expect(prisma.$queryRaw).not.toHaveBeenCalled();
  });

  it('TC-RPT-02 refuses unknown filters and groupings', async () => {
    expect((await get('/admin/reports/appointments?groupBy=year')).status).toBe(400);
    expect((await get('/admin/reports/appointments?patientId=3')).status).toBe(400);
  });

  it('TC-RPT-02 defaults to the last 30 days, ending today (FR-RPT-02)', () => {
    const p = period({});
    const days = (Date.parse(p.to) - Date.parse(p.from)) / 86400000;
    expect(days).toBe(29);
    expect(p.endsBefore - p.startsAt).toBe(30 * 86400000);
  });

  it('TC-RPT-02 refuses more than a year even when only one date is sent', async () => {
    for (const query of ['from=2000-01-01', 'from=2026-01-01&to=2027-06-01']) {
      const res = await get(`/admin/reports/appointments?${query}`);
      expect(res.status).toBe(400);
      expect(res.body.error.fields.to).toEqual(['Choose a period of up to one year.']);
    }
    expect(prisma.$queryRaw).not.toHaveBeenCalled();
  });

  it('TC-RPT-02 refuses dates outside the years 2000 to 2099', async () => {
    for (const query of ['from=1900-01-01', 'to=9999-12-31']) {
      const res = await get(`/admin/reports/appointments?${query}`);
      expect(res.status).toBe(400);
    }
    expect(prisma.$queryRaw).not.toHaveBeenCalled();
  });

  it('TC-RPT-02 refuses a start date after the default end date (today)', async () => {
    const res = await get('/admin/reports/appointments?from=2099-01-01');
    expect(res.status).toBe(400);
    expect(res.body.error.fields.to).toEqual(['The end date must be on or after the start date.']);
    expect(prisma.$queryRaw).not.toHaveBeenCalled();
  });

  it('TC-RPT-02 accepts up to 366 days, the same limit as when both dates are sent', () => {
    expect(() => period({ from: '2026-01-01', to: '2027-01-01' })).not.toThrow();
    expect(() => period({ from: '2026-01-01', to: '2027-01-02' })).toThrow();
  });

  it('TC-RPT-02 filters by clinic inside the query', async () => {
    await get('/admin/reports/appointments?clinicId=4');
    const call = prisma.$queryRaw.mock.calls[0];
    expect(sqlOf(call)).toContain('s.clinicId = ?');
    expect(call.slice(1).flat(Infinity)).toEqual(expect.arrayContaining([]));
    const values = Prisma.sql(call[0], ...call.slice(1)).values;
    expect(values).toContain(4);
  });
});

describe('privacy (FR-RPT-09, PRV-05)', () => {
  it('TC-RPT-09 TC-PRV-05 every report uses aggregated queries and never asks for patient details', async () => {
    for (const type of ['appointments', 'cancellations', 'clinics', 'services', 'users']) {
      const res = await get(`/admin/reports/${type}?from=2026-11-01&to=2026-11-30`);
      expect(res.status).toBe(200);
    }
    const sql = sqlCalls();
    expect(sql.length).toBeGreaterThan(0);
    for (const text of sql) {
      expect(text).toMatch(/COUNT\(/);
      expect(text).toMatch(/GROUP BY/);
      expect(text).not.toMatch(
        /fullName|email|mobileNumber|nicNumber|passportNumber|address|reason|patientId|`Patient`/i,
      );
    }
  });
});

describe('appointment activity (FR-RPT-03, 04)', () => {
  it('TC-RPT-03 TC-RPT-04 counts booked appointments by status, clinic and doctor, with the weekly trend', async () => {
    dayRows = [
      row('2026-11-02', 'Confirmed', 3),
      row('2026-11-03', 'Completed', 2),
      row('2026-11-10', 'Cancelled', 1, 'PATIENT'),
      row('2026-11-10', 'Rescheduled', 1),
    ];
    keyRows['s.clinicId'] = [
      { k: 1, status: 'Confirmed', source: null, n: 3n },
      { k: 1, status: 'Completed', source: null, n: 2n },
      { k: 2, status: 'Cancelled', source: 'PATIENT', n: 1n },
      { k: 2, status: 'Rescheduled', source: null, n: 1n },
    ];
    keyRows['s.doctorId'] = [{ k: 5, status: 'Confirmed', source: null, n: 7n }];
    prisma.clinic.findMany.mockResolvedValue([
      { id: 1, name: 'Colombo' },
      { id: 2, name: 'Kandy' },
    ]);
    prisma.doctor.findMany.mockResolvedValue([{ id: 5, user: { fullName: 'Nimal Perera' } }]);

    const res = await get('/admin/reports/appointments?from=2026-11-02&to=2026-11-15&groupBy=week');

    expect(res.status).toBe(200);
    expect(res.body.totals).toEqual({
      booked: 7,
      Confirmed: 3,
      Rescheduled: 1,
      Cancelled: 1,
      Completed: 2,
    });
    expect(res.body.byClinic.map((c) => [c.name, c.booked])).toEqual([
      ['Colombo', 5],
      ['Kandy', 2],
    ]);
    expect(res.body.byDoctor[0]).toMatchObject({ name: 'Dr Nimal Perera', booked: 7 });
    // 2 and 9 November 2026 are Mondays.
    expect(res.body.trend).toEqual([
      { label: '2026-11-02', value: 5 },
      { label: '2026-11-09', value: 2 },
    ]);
    expect(res.body.empty).toBe(false);
    // Only appointments that reached Confirmed count as booked (no Pending holds).
    expect(sqlCalls()[0]).toContain('a.confirmedAt IS NOT NULL');
  });

  it('TC-RPT-10 says there is no data instead of an empty table (FR-RPT-10)', async () => {
    const res = await get('/admin/reports/appointments?from=2026-11-01&to=2026-11-03');
    expect(res.body.empty).toBe(true);
    expect(res.body.trend).toEqual([
      { label: '2026-11-01', value: 0 },
      { label: '2026-11-02', value: 0 },
      { label: '2026-11-03', value: 0 },
    ]);
  });
});

describe('cancellations (FR-RPT-05)', () => {
  it('TC-RPT-05 the worked example: 20 booked, 3 cancelled by patients, 1 by the clinic', async () => {
    dayRows = [
      row('2026-11-05', 'Confirmed', 10),
      row('2026-11-06', 'Completed', 6),
      row('2026-11-06', 'Cancelled', 3, 'PATIENT'),
      row('2026-11-07', 'Cancelled', 1, 'ADMIN'),
    ];

    const res = await get('/admin/reports/cancellations?from=2026-11-01&to=2026-11-30');

    expect(res.body.totals).toEqual({
      booked: 20,
      cancelled: 4,
      rate: 20,
      byPatient: { count: 3, rate: 15 },
      byClinic: { count: 1, rate: 5 },
    });
  });

  it('TC-RPT-05 shows no rate when nothing was booked', async () => {
    const res = await get('/admin/reports/cancellations?from=2026-11-01&to=2026-11-30');
    expect(res.body.totals.rate).toBeNull();
    expect(res.body.empty).toBe(true);
  });

  it('TC-RPT-05 rounds the rate to one decimal place', () => {
    expect(rate(1, 3)).toBe(33.3);
    expect(rate(2, 3)).toBe(66.7);
    expect(rate(0, 0)).toBeNull();
  });
});

describe('clinic activity (FR-RPT-06)', () => {
  it('TC-RPT-06 includes every active clinic, even with zero, and the rows add up to the totals', async () => {
    keyRows['s.clinicId'] = [
      { k: 1, status: 'Completed', source: null, n: 4n },
      { k: 1, status: 'Cancelled', source: 'PATIENT', n: 1n },
    ];
    prisma.clinic.findMany.mockResolvedValue([
      { id: 1, name: 'Colombo' },
      { id: 2, name: 'Kandy' },
    ]);

    const res = await get('/admin/reports/clinics?from=2026-11-01&to=2026-11-30');

    expect(res.body.clinics).toEqual([
      { id: 1, name: 'Colombo', booked: 5, cancelled: 1, completed: 4 },
      { id: 2, name: 'Kandy', booked: 0, cancelled: 0, completed: 0 },
    ]);
    expect(res.body.totals).toEqual({ booked: 5, cancelled: 1, completed: 4 });
  });
});

describe('service demand (FR-RPT-07)', () => {
  it('TC-RPT-07 lists services from highest demand, with completed separately and by specialisation', async () => {
    keyRows['a.serviceId'] = [
      { k: 3, status: 'Confirmed', source: null, n: 2n },
      { k: 4, status: 'Completed', source: null, n: 5n },
      { k: 4, status: 'Confirmed', source: null, n: 1n },
    ];
    prisma.service.findMany.mockResolvedValue([
      { id: 3, name: 'ECG', specialisation: { id: 1, name: 'Cardiology' } },
      { id: 4, name: 'Heart Assessment', specialisation: { id: 1, name: 'Cardiology' } },
    ]);

    const res = await get('/admin/reports/services?from=2026-11-01&to=2026-11-30');

    expect(res.body.services.map((s) => [s.name, s.booked, s.completed])).toEqual([
      ['Heart Assessment', 6, 5],
      ['ECG', 2, 0],
    ]);
    expect(res.body.specialisations).toEqual([{ name: 'Cardiology', booked: 8, completed: 5 }]);
    expect(res.body.totals).toEqual({ booked: 8, completed: 5 });
  });
});

describe('user activity (FR-RPT-08)', () => {
  it('TC-RPT-08 counts registrations, logins and failed logins, and active users by role', async () => {
    userRows = {
      registrations: [{ day: new Date('2026-11-02T00:00:00Z'), n: 4n }],
      logins: [
        { day: new Date('2026-11-02T00:00:00Z'), action: 'LOGIN_SUCCESS', n: 9n },
        { day: new Date('2026-11-03T00:00:00Z'), action: 'LOGIN_FAILED', n: 2n },
      ],
      roles: [
        { role: 'PATIENT', n: 120n },
        { role: 'DOCTOR', n: 8n },
      ],
    };

    const res = await get('/admin/reports/users?from=2026-11-02&to=2026-11-03');

    expect(res.body.totals).toEqual({ newPatients: 4, logins: 9, failedLogins: 2 });
    expect(res.body.activeUsersByRole).toEqual({ PATIENT: 120, DOCTOR: 8 });
    expect(res.body.trend).toEqual([
      { label: '2026-11-02', newPatients: 4, logins: 9, failedLogins: 0 },
      { label: '2026-11-03', newPatients: 0, logins: 0, failedLogins: 2 },
    ]);
    expect(res.body.clinicFilterApplies).toBe(false);
  });
});

describe('grouping by day, week or month (FR-RPT-03)', () => {
  it('TC-RPT-03 lists every bucket in the period, in order', () => {
    const p = { from: '2026-10-30', to: '2026-11-03' };
    expect(bucketsIn(p, 'day')).toHaveLength(5);
    expect(bucketsIn(p, 'week')).toEqual(['2026-10-26', '2026-11-02']);
    expect(bucketsIn(p, 'month')).toEqual(['2026-10', '2026-11']);
  });
});
