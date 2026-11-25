// CC-58 security tests: the real API on real MySQL, attacked the way the ticket lists
// (injection, XSS, broken access control, brute force, CSRF, sessions). Each test names
// the CC-9 requirement it proves; results go in docs/testing/security-test-report.md.
// Only our own test system is attacked, with fictional test accounts.
const jwt = require('jsonwebtoken');
const request = require('supertest');

const { prisma, tag, randomNic, createPatient, createBookingFixture } = require('./helpers');
const app = require('../../src/app');
const { hashPassword } = require('../../src/lib/password');

afterAll(() => prisma.$disconnect());

const PASSWORD = 'seven blue herons over the lagoon';
const H = { 'X-ChronoCare-Request': '1' };

const send = (agent, method, path, body) => {
  const req = agent[method](`/api${path}`).set(H);
  return body === undefined ? req : req.send(body);
};
const login = (agent, email, password = PASSWORD) =>
  send(agent, 'post', '/auth/login', { email, password });

async function roleId(code) {
  return (await prisma.role.findUniqueOrThrow({ where: { code } })).id;
}

// A user of any role with a known password, and an agent that is logged in as them.
async function userWithRole(code) {
  const t = tag();
  const email = `${code.toLowerCase()}.${t}@cc58.test`;
  const data = {
    roleId: await roleId(code),
    fullName: `CC58 ${code} ${t}`,
    email,
    emailVerifiedAt: new Date(),
    passwordHash: await hashPassword(PASSWORD),
  };
  if (code === 'PATIENT') {
    data.patient = { create: { mobileNumber: '0771234567', nicNumber: randomNic() } };
  }
  if (code === 'DOCTOR') {
    const service = await prisma.service.findFirstOrThrow({ where: { isActive: true } });
    data.doctor = {
      create: {
        specialisationId: service.specialisationId,
        slmcNumber: `SLMC-58-${t}`,
        mobileNumber: '0711234567',
        consultationFee: '2500.00',
      },
    };
  }
  if (code === 'RECEPTIONIST') {
    const clinic = await prisma.clinic.findFirstOrThrow({ where: { isActive: true } });
    data.receptionistClinics = { create: { clinicId: clinic.id } };
  }
  const user = await prisma.user.create({ data, include: { patient: true } });
  const agent = request.agent(app);
  const res = await login(agent, email);
  expect(res.status).toBe(200);
  return { user, agent, email, cookie: res.headers['set-cookie'] };
}

let as; // one logged-in agent per role
beforeAll(async () => {
  const [PATIENT, DOCTOR, RECEPTIONIST, ADMIN] = await Promise.all(
    ['PATIENT', 'DOCTOR', 'RECEPTIONIST', 'ADMIN'].map(userWithRole),
  );
  as = { PATIENT, DOCTOR, RECEPTIONIST, ADMIN };
});

// ---------------------------------------------------------------------------
// Broken access control (OWASP A01; SEC-AC-01, SEC-AC-02, SEC-AC-03)
// ---------------------------------------------------------------------------
const ROUTES = [
  // [method, path, the only role allowed]
  ['get', '/admin/users', 'ADMIN'],
  ['get', '/admin/audit-log', 'ADMIN'],
  ['get', '/admin/doctors', 'ADMIN'],
  ['get', '/admin/clinics', 'ADMIN'],
  ['get', '/admin/closure-requests', 'ADMIN'],
  ['get', '/admin/reports/appointments', 'ADMIN'],
  ['post', '/admin/users/1/unlock', 'ADMIN'],
  ['get', '/doctors/me/dashboard', 'DOCTOR'],
  ['get', '/doctors/me/sessions', 'DOCTOR'],
  ['get', '/patients/me/dashboard', 'PATIENT'],
  ['get', '/patients/me/appointments', 'PATIENT'],
  ['post', '/appointments', 'PATIENT'],
];

describe('access control: every role only reaches its own routes (SEC-AC-01, SEC-AC-03)', () => {
  test.each(ROUTES)('%s %s without a login answers 401', async (method, path) => {
    expect((await send(request(app), method, path, {})).status).toBe(401);
  });

  test.each(ROUTES)(
    '%s %s refuses every role except %s with 403',
    async (method, path, allowed) => {
      for (const role of Object.keys(as)) {
        const res = await send(as[role].agent, method, path, {});
        if (role === allowed) {
          expect([401, 403]).not.toContain(res.status);
        } else {
          expect({ role, status: res.status }).toEqual({ role, status: 403 });
        }
      }
    },
  );

  test('an unknown /api address answers 401 without a login, so routes cannot be listed', async () => {
    expect((await request(app).get('/api/admin/secret-export')).status).toBe(401);
    expect((await request(app).get('/api/x/../admin/users')).status).toBe(401);
  });
});

describe("IDOR: a patient cannot see or change another patient's appointment (SEC-AC-02)", () => {
  test('reading, listing and confirming patient B’s hold all fail for patient A', async () => {
    const fixture = await createBookingFixture();
    const b = await userWithRole('PATIENT');
    const hold = await send(b.agent, 'post', '/appointments', {
      timeSlotId: fixture.slot.id,
      serviceId: fixture.service.id,
      consultationTypeId: fixture.consultationType.id,
    });
    expect(hold.status).toBe(201);
    const appointment = await prisma.appointment.findFirstOrThrow({
      where: { patientId: b.user.patient.id, timeSlotId: fixture.slot.id },
    });

    const a = as.PATIENT.agent;
    expect((await send(a, 'get', `/patients/me/appointments/${appointment.id}`)).status).toBe(404);
    const list = await send(a, 'get', '/patients/me/appointments');
    expect(JSON.stringify(list.body)).not.toContain(appointment.reference);
    const confirm = await send(a, 'post', `/appointments/${appointment.id}/confirm`, {});
    expect([403, 404]).toContain(confirm.status);

    const after = await prisma.appointment.findUnique({ where: { id: appointment.id } });
    expect(after).toMatchObject({ status: 'Pending', confirmedAt: null });
    // The owner still can.
    expect((await send(b.agent, 'get', `/patients/me/appointments/${appointment.id}`)).status).toBe(
      200,
    );
  });

  test('changing the ID in an admin route does not help a patient', async () => {
    const res = await send(as.PATIENT.agent, 'get', `/admin/users/${as.ADMIN.user.id}`);
    expect(res.status).toBe(403);
  });
});

describe('mass assignment: extra fields cannot raise a role or change identity (SEC-AC-03, SEC-IN-01)', () => {
  test('a profile update refuses email, role and NIC fields, and nothing changes', async () => {
    for (const body of [
      { email: 'other@cc58.test' },
      { role: 'ADMIN' },
      { roleId: 4 },
      { nicNumber: '1' },
    ]) {
      expect((await send(as.PATIENT.agent, 'patch', '/users/me', body)).status).toBe(400);
    }
    const user = await prisma.user.findUnique({
      where: { id: as.PATIENT.user.id },
      include: { role: true },
    });
    expect(user.email).toBe(as.PATIENT.email);
    expect(user.role.code).toBe('PATIENT');
  });
});

// ---------------------------------------------------------------------------
// Injection (OWASP A03; SEC-IN-01, SEC-IN-02)
// ---------------------------------------------------------------------------
const SQL = [
  "' OR '1'='1",
  "' OR 1=1 -- ",
  "x'; DROP TABLE `User`; -- ",
  "' UNION SELECT email, passwordHash FROM `User` -- ",
  '%',
  '_',
];

describe('SQL injection changes nothing and returns nothing extra (SEC-IN-02)', () => {
  test('login: injection in the password is just a wrong password', async () => {
    for (const payload of SQL) {
      const res = await login(request(app), as.DOCTOR.email, payload);
      expect(res.status).toBe(401);
    }
    // The doctor was not locked by these (wrong passwords count, but 6 > 5, so reset first).
    await prisma.user.update({
      where: { id: as.DOCTOR.user.id },
      data: { failedLoginCount: 0, lockedUntil: null },
    });
  });

  test('login: injection in the email is refused as an invalid email', async () => {
    const res = await login(request(app), "admin@chronocare.test' OR '1'='1");
    expect(res.status).toBe(400);
  });

  test.each(SQL)('doctor search: the name %j finds no doctors', async (payload) => {
    // "%" and "_" are LIKE wildcards: before F-03 they matched every doctor.
    const res = await request(app).get('/api/doctors').query({ name: payload });
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([]);
  });

  test('doctor search still finds a doctor by part of the name', async () => {
    const doctor = await prisma.doctor.findFirstOrThrow({
      where: { isActive: true, user: { isActive: true } },
      include: { user: true },
    });
    const part = doctor.user.fullName.split(' ').pop();
    const res = await request(app).get('/api/doctors').query({ name: part, limit: '100' });
    expect(res.status).toBe(200);
    expect(res.body.pagination.totalItems).toBeGreaterThan(0);
  });

  test('ids: injection in a query or URL id is refused, never a server error', async () => {
    const query = await request(app).get('/api/doctors').query({ specialisationId: '1 OR 1=1' });
    expect(query.status).toBe(400);
    const path = await request(app).get(`/api/doctors/${encodeURIComponent('1 OR 1=1')}`);
    expect([400, 404]).toContain(path.status);
    const confirm = await send(
      as.PATIENT.agent,
      'post',
      `/appointments/${encodeURIComponent('1;DROP')}/confirm`,
      {},
    );
    expect(confirm.status).toBe(400);
  });

  test('the database is untouched afterwards', async () => {
    expect(await prisma.user.count()).toBeGreaterThan(4);
    expect(await prisma.user.findUnique({ where: { id: as.ADMIN.user.id } })).not.toBeNull();
  });
});

// ---------------------------------------------------------------------------
// Cross-site scripting (OWASP A03; SEC-IN-03, SEC-IN-04)
// ---------------------------------------------------------------------------
describe('XSS: script in user text is stored as plain text and served as JSON (SEC-IN-03)', () => {
  const XSS = '<script>alert(1)</script><img src=x onerror=alert(2)>';

  test('a profile address with script comes back unchanged, as JSON, with a strict CSP', async () => {
    const save = await send(as.PATIENT.agent, 'patch', '/users/me', { address: XSS });
    expect(save.status).toBe(200);

    const res = await send(as.PATIENT.agent, 'get', '/users/me');
    expect(res.headers['content-type']).toMatch(/^application\/json/);
    expect(JSON.stringify(res.body)).toContain(JSON.stringify(XSS).slice(1, -1));
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['content-security-policy']).toMatch(/script-src 'self'/);
    expect(res.headers['content-security-policy']).toMatch(/script-src-attr 'none'/);
  });
});

// ---------------------------------------------------------------------------
// Brute force and login messages (OWASP A07; SEC-PW-04, SEC-PW-05, SEC-LOG-03)
// ---------------------------------------------------------------------------
describe('brute force: 5 wrong passwords lock the account for 15 minutes (SEC-PW-05)', () => {
  test('the lock holds even for the right password, and the message never changes', async () => {
    const target = await createPatient();
    await prisma.user.update({
      where: { id: target.id },
      data: { passwordHash: await hashPassword(PASSWORD) },
    });
    const wrong = 'guess-number-one-for-cc58';

    const unknown = await login(request(app), `nobody.${tag()}@cc58.test`, wrong);
    const answers = [];
    for (let i = 0; i < 5; i += 1) answers.push(await login(request(app), target.email, wrong));
    const right = await login(request(app), target.email, PASSWORD);

    // SEC-PW-04: unknown email, wrong password and locked account look the same.
    for (const res of [unknown, ...answers, right]) {
      expect(res.status).toBe(401);
      expect(res.body).toEqual(unknown.body);
      expect(res.headers['set-cookie'] || []).not.toEqual(
        expect.arrayContaining([expect.stringMatching(/^cc_session=[^;]+/)]),
      );
    }

    const user = await prisma.user.findUnique({ where: { id: target.id } });
    const minutes = (user.lockedUntil.getTime() - Date.now()) / 60000;
    expect(minutes).toBeGreaterThan(14);
    expect(minutes).toBeLessThanOrEqual(15);

    // SEC-LOG-03: the failures are logged, and no audit row contains the password tried.
    const rows = await prisma.auditLog.findMany({ where: { userId: target.id } });
    expect(rows.filter((r) => r.action === 'LOGIN_FAILED').length).toBeGreaterThanOrEqual(5);
    expect(JSON.stringify(rows, (k, v) => (typeof v === 'bigint' ? String(v) : v))).not.toContain(
      wrong,
    );
  });
});

// ---------------------------------------------------------------------------
// Sessions (OWASP A07; SEC-SES-01 to 04, SEC-AC-04)
// ---------------------------------------------------------------------------
describe('sessions (SEC-SES-01 to 04, SEC-AC-04)', () => {
  const cookieValue = (setCookie) =>
    setCookie.find((c) => c.startsWith('cc_session=')).split(';')[0];
  const withCookie = (cookie, path = '/auth/me') =>
    request(app).get(`/api${path}`).set('Cookie', cookie);

  test('the cookie is HttpOnly, SameSite=Lax and only sent to /api (SEC-SES-02)', () => {
    const cookie = as.PATIENT.cookie.find((c) => c.startsWith('cc_session='));
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Lax/i);
    expect(cookie).toMatch(/Path=\/api/i);
    // Secure is set when NODE_ENV is production (session.js); tests run as "test".
  });

  test('each login gets a new session token (SEC-SES-04)', async () => {
    const one = await login(request(app), as.RECEPTIONIST.email);
    const two = await login(request(app), as.RECEPTIONIST.email);
    expect(cookieValue(one.headers['set-cookie'])).not.toBe(cookieValue(two.headers['set-cookie']));
  });

  test('after logout, a saved copy of the cookie no longer works (SEC-SES-03)', async () => {
    const agent = request.agent(app);
    const res = await login(agent, as.RECEPTIONIST.email);
    const saved = cookieValue(res.headers['set-cookie']);
    expect((await withCookie(saved)).status).toBe(200);

    expect((await send(agent, 'post', '/auth/logout', {})).status).toBeLessThan(300);
    expect((await withCookie(saved)).status).toBe(401);
  });

  test('30 minutes idle or 8 hours in total ends the session on the server (SEC-SES-01)', async () => {
    const idle = cookieValue(
      (await login(request(app), as.RECEPTIONIST.email)).headers['set-cookie'],
    );
    const old = cookieValue(
      (await login(request(app), as.RECEPTIONIST.email)).headers['set-cookie'],
    );
    const [idleRow, oldRow] = await prisma.userSession
      .findMany({
        where: { userId: as.RECEPTIONIST.user.id, revokedAt: null },
        orderBy: { id: 'desc' },
        take: 2,
      })
      .then((rows) => rows.reverse());
    await prisma.userSession.update({
      where: { id: idleRow.id },
      data: { lastActivityAt: new Date(Date.now() - 31 * 60 * 1000) },
    });
    await prisma.userSession.update({
      where: { id: oldRow.id },
      data: { expiresAt: new Date(Date.now() - 1000) },
    });

    expect((await withCookie(idle)).status).toBe(401);
    expect((await withCookie(old)).status).toBe(401);
    const ended = await prisma.userSession.findUnique({ where: { id: idleRow.id } });
    expect(ended.revokedAt).not.toBeNull();
  });

  test('a forged cookie is refused: unsigned, wrong key, or another user ID (SEC-SES-02)', async () => {
    const claims = { sid: 'made-up', sub: String(as.ADMIN.user.id) };
    const unsigned = jwt.sign(claims, null, { algorithm: 'none' });
    const wrongKey = jwt.sign(claims, 'not-the-server-secret-0123456789abcdef', {
      algorithm: 'HS256',
      issuer: 'chronocare-api',
      audience: 'chronocare-web',
    });
    for (const token of [unsigned, wrongKey, 'garbage']) {
      expect((await withCookie(`cc_session=${token}`)).status).toBe(401);
    }
  });

  test('deactivating an account ends its open session at once (SEC-AC-04)', async () => {
    const victim = await userWithRole('PATIENT');
    expect((await send(victim.agent, 'get', '/auth/me')).status).toBe(200);

    await prisma.user.update({ where: { id: victim.user.id }, data: { isActive: false } });

    expect((await send(victim.agent, 'get', '/auth/me')).status).toBe(401);
  });

  test('a role change takes effect on the next request, not at the next login (SEC-AC-04)', async () => {
    const staff = await userWithRole('ADMIN');
    expect((await send(staff.agent, 'get', '/admin/users')).status).toBe(200);

    await prisma.user.update({
      where: { id: staff.user.id },
      data: { roleId: await roleId('RECEPTIONIST') },
    });

    expect((await send(staff.agent, 'get', '/admin/users')).status).toBe(403);
  });
});

// ---------------------------------------------------------------------------
// CSRF (OWASP A01; SEC-IN-05) and safe errors (SEC-DATA-05)
// ---------------------------------------------------------------------------
describe('CSRF: a logged-in browser cannot be tricked into changing data (SEC-IN-05)', () => {
  test('no custom header, or another website as Origin, is refused and changes nothing', async () => {
    const victim = await userWithRole('PATIENT');

    const noHeader = await victim.agent.patch('/api/users/me').send({ address: 'forged' });
    const evil = await victim.agent
      .patch('/api/users/me')
      .set(H)
      .set('Origin', 'https://evil.example')
      .send({ address: 'forged' });
    const nullOrigin = await victim.agent.post('/api/auth/logout').set(H).set('Origin', 'null');

    expect([noHeader.status, evil.status, nullOrigin.status]).toEqual([403, 403, 403]);
    const patient = await prisma.patient.findUnique({ where: { userId: victim.user.id } });
    expect(patient.address).not.toBe('forged');
    expect((await send(victim.agent, 'get', '/auth/me')).status).toBe(200); // logout was refused
  });

  test('another website gets no CORS permission to read answers', async () => {
    const res = await request(app)
      .options('/api/users/me')
      .set('Origin', 'https://evil.example')
      .set('Access-Control-Request-Method', 'PATCH');
    expect(res.headers['access-control-allow-origin']).not.toBe('https://evil.example');
  });
});

describe('errors show no technical details (SEC-DATA-05)', () => {
  test('broken JSON gets a fixed message that does not repeat the request (F-01)', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .set(H)
      .set('Content-Type', 'application/json')
      .send('{"email": "x@cc58.test", "password": <script>');
    expect(res.status).toBe(400);
    expect(res.body).toEqual({
      error: { code: 'INVALID_JSON', message: 'The request body is not valid JSON.' },
    });
  });

  test('a body over 100 kB is refused with 413', async () => {
    const res = await send(request(app), 'post', '/auth/login', { email: 'a'.repeat(200000) });
    expect(res.status).toBe(413);
    expect(res.body.error.code).toBe('PAYLOAD_TOO_LARGE');
  });

  test('responses never say which server or framework runs the API', async () => {
    const res = await request(app).get('/api/health');
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['referrer-policy']).toBe('no-referrer');
    expect(res.headers['content-security-policy']).toMatch(/frame-ancestors 'self'/);
  });
});
