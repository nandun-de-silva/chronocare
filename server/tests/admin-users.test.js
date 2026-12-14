// User management by the administrator (CC-40) and account setup links (UC-48).
// The database and the mail server are fakes; the session cookie is made like login's.
const request = require('supertest');
const jwt = require('jsonwebtoken');

jest.mock('../src/lib/prisma', () => {
  const tx = {
    role: { findUniqueOrThrow: jest.fn() },
    user: { create: jest.fn(), update: jest.fn(), updateMany: jest.fn() },
    userSession: { updateMany: jest.fn() },
    accountToken: {
      findUnique: jest.fn(),
      updateMany: jest.fn(),
      create: jest.fn(),
    },
    receptionistClinic: { updateMany: jest.fn(), upsert: jest.fn() },
    auditLog: { create: jest.fn() },
    $queryRaw: jest.fn(),
  };
  return {
    userSession: { findUnique: jest.fn(), update: jest.fn(), updateMany: jest.fn() },
    user: { findUnique: jest.fn(), findMany: jest.fn(), count: jest.fn() },
    clinic: { count: jest.fn(), findMany: jest.fn() },
    accountToken: { findUnique: jest.fn() },
    notification: { create: jest.fn() },
    auditLog: { create: jest.fn() },
    $transaction: jest.fn((work) => work(tx)),
    tx,
  };
});
jest.mock('../src/lib/mailer', () => ({ sendMail: jest.fn() }));
jest.mock('../src/lib/password', () => ({
  hashPassword: jest.fn(async () => 'new-bcrypt-hash'),
  verifyPassword: jest.fn(),
}));

const app = require('../src/app');
const prisma = require('../src/lib/prisma');
const { sendMail } = require('../src/lib/mailer');

const ADMIN_ID = 7;
const cookie = `cc_session=${jwt.sign({ sid: 'admin-session', sub: String(ADMIN_ID) }, process.env.JWT_SECRET, { algorithm: 'HS256', issuer: 'chronocare-api', audience: 'chronocare-web', expiresIn: 3600 })}`;

// The logged-in user's session row (requireAuth reads it on every request).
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

// A user row as admin-users.service selects it.
function userRow(overrides = {}) {
  return {
    id: 21,
    fullName: 'Ishara Fernando',
    email: 'ishara@example.com',
    isActive: true,
    passwordHash: 'some-hash',
    lockedUntil: null,
    emailVerifiedAt: new Date(),
    lastLoginAt: null,
    createdAt: new Date(),
    role: { code: 'RECEPTIONIST' },
    receptionistClinics: [{ clinic: { id: 1, name: 'Colombo' } }],
    doctor: null,
    ...overrides,
  };
}

const api = (method, path, body) => {
  const r = request(app)[method](`/api${path}`).set('Cookie', cookie);
  if (method !== 'get') r.set('X-ChronoCare-Request', '1');
  return body ? r.send(body) : r;
};
const afterAnswer = () => new Promise((resolve) => setImmediate(resolve));
const auditActions = () => prisma.tx.auditLog.create.mock.calls.map((c) => c[0].data.action);

beforeEach(() => {
  jest.clearAllMocks();
  loggedInAs('ADMIN');
  sendMail.mockResolvedValue();
  prisma.user.findUnique.mockResolvedValue(userRow());
  prisma.clinic.count.mockImplementation(async ({ where }) => where.id.in.length);
  prisma.tx.role.findUniqueOrThrow.mockImplementation(async ({ where }) => ({
    id: { PATIENT: 1, DOCTOR: 2, RECEPTIONIST: 3, ADMIN: 4 }[where.code],
  }));
  prisma.tx.user.create.mockResolvedValue({ id: 30 });
  prisma.tx.accountToken.updateMany.mockResolvedValue({ count: 0 });
  // Two active administrators unless a test says otherwise.
  prisma.tx.$queryRaw.mockResolvedValue([{ id: ADMIN_ID }, { id: 21 }]);
});

describe('only administrators', () => {
  it.each(['PATIENT', 'DOCTOR', 'RECEPTIONIST'])(
    '%s gets 403 on every user route',
    async (role) => {
      loggedInAs(role);
      const answers = await Promise.all([
        api('get', '/admin/users'),
        api('post', '/admin/users', { fullName: 'A B', email: 'a@b.com', role: 'ADMIN' }),
        api('patch', '/admin/users/21/role', { role: 'ADMIN' }),
        api('post', '/admin/users/21/deactivate'),
      ]);
      expect(answers.map((r) => r.status)).toEqual([403, 403, 403, 403]);
      expect(prisma.$transaction).not.toHaveBeenCalled();
    },
  );
});

describe('list and view (FR-USR-02, FR-USR-03)', () => {
  it('searches by name or email, filters by role and status, 20 per page', async () => {
    prisma.user.count.mockResolvedValue(1);
    prisma.user.findMany.mockResolvedValue([userRow({ passwordHash: null })]);

    const res = await api('get', '/admin/users?search=ish&role=RECEPTIONIST&status=PENDING_SETUP');

    expect(res.status).toBe(200);
    expect(res.body.users[0]).toMatchObject({
      id: 21,
      status: 'PENDING_SETUP',
      clinics: [{ name: 'Colombo' }],
    });
    expect(res.body.users[0]).not.toHaveProperty('passwordHash');
    const { where, take } = prisma.user.findMany.mock.calls[0][0];
    expect(take).toBe(20);
    expect(where.AND).toEqual([
      { OR: [{ fullName: { contains: 'ish' } }, { email: { contains: 'ish' } }] },
      { role: { code: 'RECEPTIONIST' } },
      { isActive: true, passwordHash: null },
    ]);
  });

  it("audits opening a patient's account, and shows nothing if the audit fails (SEC-LOG-02)", async () => {
    prisma.user.findUnique.mockResolvedValue(userRow({ role: { code: 'PATIENT' } }));

    expect((await api('get', '/admin/users/21')).status).toBe(200);
    expect(prisma.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        userId: ADMIN_ID,
        action: 'PATIENT_RECORD_VIEWED',
        recordType: 'User',
        recordId: '21',
      }),
    });

    prisma.auditLog.create.mockRejectedValueOnce(new Error('audit down'));
    jest.spyOn(console, 'error').mockImplementation(() => {});
    const failed = await api('get', '/admin/users/21');
    expect(failed.status).toBe(500);
    expect(failed.body).not.toHaveProperty('email');
  });

  it('does not audit opening a staff account, which is not a patient record', async () => {
    prisma.user.findUnique.mockResolvedValue(userRow());

    expect((await api('get', '/admin/users/21')).status).toBe(200);
    const actions = prisma.auditLog.create.mock.calls.map((c) => c[0].data.action);
    expect(actions).not.toContain('PATIENT_RECORD_VIEWED');
  });

  it('refuses unknown filters and answers 404 for a missing or bad id', async () => {
    expect((await api('get', '/admin/users?role=OWNER')).status).toBe(400);
    prisma.user.findUnique.mockResolvedValue(null);
    expect((await api('get', '/admin/users/999')).status).toBe(404);
    expect((await api('get', '/admin/users/abc')).status).toBe(404);
  });
});

describe('create a staff account (FR-USR-01, SEC-ID-05)', () => {
  const form = {
    fullName: 'Ishara Fernando',
    email: 'ISHARA@example.com',
    role: 'RECEPTIONIST',
    clinicIds: [1],
  };

  it('creates the account with NO password, a 72-hour setup link and the audit row', async () => {
    const res = await api('post', '/admin/users', form);
    expect(res.status).toBe(201);

    const { data } = prisma.tx.user.create.mock.calls[0][0];
    expect(data).toMatchObject({ roleId: 3, email: 'ishara@example.com', passwordHash: null });
    expect(data.receptionistClinics.create).toEqual([{ clinicId: 1 }]);

    const token = prisma.tx.accountToken.create.mock.calls[0][0].data;
    expect(token.purpose).toBe('ACCOUNT_SETUP');
    const hours = (token.expiresAt.getTime() - Date.now()) / 3600000;
    expect(hours).toBeGreaterThan(71.9);
    expect(hours).toBeLessThanOrEqual(72);

    expect(prisma.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        action: 'ACCOUNT_CREATED',
        userId: ADMIN_ID,
        recordId: '30',
      }),
    });

    await afterAnswer();
    const mail = sendMail.mock.calls[0][0];
    expect(mail.to).toBe('ishara@example.com');
    expect(mail.text).toMatch(/\/setup-account#token=[A-Za-z0-9_-]{43}\n/);
  });

  it('never accepts a password, a patient or doctor role, or an unknown clinic', async () => {
    expect((await api('post', '/admin/users', { ...form, password: 'x'.repeat(20) })).status).toBe(
      400,
    );
    expect((await api('post', '/admin/users', { ...form, role: 'DOCTOR' })).status).toBe(400);
    expect((await api('post', '/admin/users', { ...form, role: 'PATIENT' })).status).toBe(400);
    prisma.clinic.count.mockResolvedValue(0);
    expect((await api('post', '/admin/users', form)).status).toBe(400);
    expect(prisma.tx.user.create).not.toHaveBeenCalled();
  });

  it('answers 409 EMAIL_TAKEN when the email is already used', async () => {
    prisma.tx.user.create.mockRejectedValue(Object.assign(new Error('dup'), { code: 'P2002' }));
    const res = await api('post', '/admin/users', form);
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EMAIL_TAKEN');
  });
});

describe('role changes and deactivation (FR-USR-04, 05, 07, SEC-AC-04)', () => {
  it('a role change ends the user’s sessions and writes ROLE_CHANGED in one transaction', async () => {
    const res = await api('patch', '/admin/users/21/role', { role: 'ADMIN' });
    expect(res.status).toBe(200);
    expect(prisma.tx.user.update).toHaveBeenCalledWith({ where: { id: 21 }, data: { roleId: 4 } });
    expect(prisma.tx.userSession.updateMany).toHaveBeenCalledWith({
      where: { userId: 21, revokedAt: null },
      data: { revokedAt: expect.any(Date) },
    });
    expect(prisma.tx.receptionistClinic.updateMany).toHaveBeenCalled(); // old clinics ended
    expect(auditActions()).toEqual(['ROLE_CHANGED']);
  });

  it('the last active administrator cannot be demoted or deactivated', async () => {
    prisma.user.findUnique.mockResolvedValue(userRow({ role: { code: 'ADMIN' } }));
    prisma.tx.$queryRaw.mockResolvedValue([{ id: 21 }]); // the only active admin

    const demote = await api('patch', '/admin/users/21/role', { role: 'RECEPTIONIST' });
    const off = await api('post', '/admin/users/21/deactivate');

    expect(demote.status).toBe(409);
    expect(off.status).toBe(409);
    expect(demote.body.error.code).toBe('LAST_ADMIN');
    expect(prisma.tx.user.update).not.toHaveBeenCalled();
    expect(prisma.tx.userSession.updateMany).not.toHaveBeenCalled();
  });

  it('another administrator can be demoted while one remains', async () => {
    prisma.user.findUnique.mockResolvedValue(userRow({ role: { code: 'ADMIN' } }));
    expect((await api('patch', '/admin/users/21/role', { role: 'RECEPTIONIST' })).status).toBe(200);
  });

  it('an administrator cannot demote or deactivate themselves', async () => {
    expect(
      (await api('patch', `/admin/users/${ADMIN_ID}/role`, { role: 'RECEPTIONIST' })).status,
    ).toBe(409);
    expect((await api('post', `/admin/users/${ADMIN_ID}/deactivate`)).status).toBe(409);
  });

  it('patients and doctors keep their role; doctors are deactivated on the Doctors page', async () => {
    prisma.user.findUnique.mockResolvedValue(userRow({ role: { code: 'PATIENT' } }));
    expect((await api('patch', '/admin/users/21/role', { role: 'ADMIN' })).body.error.code).toBe(
      'ROLE_CHANGE_NOT_SUPPORTED',
    );
    prisma.user.findUnique.mockResolvedValue(userRow({ role: { code: 'DOCTOR' } }));
    expect((await api('post', '/admin/users/21/deactivate')).body.error.code).toBe(
      'MANAGED_ON_DOCTORS_PAGE',
    );
  });

  it('deactivation keeps the records, ends sessions and unused links, and is audited', async () => {
    const res = await api('post', '/admin/users/21/deactivate');
    expect(res.status).toBe(200);
    expect(prisma.tx.user.update).toHaveBeenCalledWith({
      where: { id: 21 },
      data: { isActive: false },
    });
    expect(prisma.tx.userSession.updateMany).toHaveBeenCalled();
    expect(prisma.tx.accountToken.updateMany).toHaveBeenCalledWith({
      where: { userId: 21, usedAt: null },
      data: { usedAt: expect.any(Date) },
    });
    expect(auditActions()).toEqual(['ACCOUNT_DEACTIVATED']);
  });

  it('reactivation is audited', async () => {
    prisma.user.findUnique.mockResolvedValue(userRow({ isActive: false }));
    expect((await api('post', '/admin/users/21/reactivate')).status).toBe(200);
    expect(auditActions()).toEqual(['ACCOUNT_REACTIVATED']);
  });
});

describe('clinics, unlock and setup links', () => {
  it('replacing a receptionist’s clinics ends the old ones, ends sessions and is audited', async () => {
    const res = await api('put', '/admin/users/21/clinics', { clinicIds: [2, 3] });
    expect(res.status).toBe(200);
    expect(prisma.tx.receptionistClinic.updateMany.mock.calls[0][0].where).toEqual({
      userId: 21,
      isActive: true,
      clinicId: { notIn: [2, 3] },
    });
    expect(prisma.tx.receptionistClinic.upsert).toHaveBeenCalledTimes(2);
    expect(prisma.tx.userSession.updateMany).toHaveBeenCalled();
    expect(auditActions()).toEqual(['CLINIC_ASSIGNMENT_CHANGED']);
  });

  it('clinics can be set for receptionists only', async () => {
    prisma.user.findUnique.mockResolvedValue(userRow({ role: { code: 'ADMIN' } }));
    expect((await api('put', '/admin/users/21/clinics', { clinicIds: [1] })).status).toBe(409);
  });

  it('unlock clears the lock-out and is audited', async () => {
    await api('post', '/admin/users/21/unlock');
    expect(prisma.tx.user.update).toHaveBeenCalledWith({
      where: { id: 21 },
      data: { failedLoginCount: 0, mfaFailedCount: 0, lockedUntil: null },
    });
    expect(auditActions()).toEqual(['ACCOUNT_UNLOCKED']);
  });

  it('resends a setup link only while setup is pending', async () => {
    expect((await api('post', '/admin/users/21/resend-setup')).status).toBe(409); // has a password
    prisma.user.findUnique.mockResolvedValue(userRow({ passwordHash: null }));
    expect((await api('post', '/admin/users/21/resend-setup')).status).toBe(202);
    expect(auditActions()).toEqual(['SETUP_LINK_RESENT']);
    await afterAnswer();
    expect(sendMail).toHaveBeenCalledTimes(1);
  });
});

describe('POST /api/auth/setup-account (UC-48)', () => {
  const TOKEN = 'Abc123_valid-looking-token-of-43-characters';
  const link = (overrides = {}) => ({
    purpose: 'ACCOUNT_SETUP',
    usedAt: null,
    expiresAt: new Date(Date.now() + 3600000),
    user: {
      id: 30,
      fullName: 'Ishara Fernando',
      email: 'ishara@example.com',
      isActive: true,
      passwordHash: null,
      role: { code: 'RECEPTIONIST' },
    },
    ...overrides,
  });
  const publicPost = (path, body) =>
    request(app).post(`/api${path}`).set('X-ChronoCare-Request', '1').send(body);

  beforeEach(() => {
    prisma.accountToken.findUnique.mockResolvedValue(link());
    prisma.tx.accountToken.findUnique.mockResolvedValue({
      id: 9,
      userId: 30,
      purpose: 'ACCOUNT_SETUP',
    });
    prisma.tx.accountToken.updateMany.mockResolvedValue({ count: 1 });
    prisma.tx.user.updateMany.mockResolvedValue({ count: 1 });
  });

  it('shows the name, email and role for a valid link, without logging in', async () => {
    const res = await publicPost('/auth/setup-account/details', { token: TOKEN });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      fullName: 'Ishara Fernando',
      email: 'ishara@example.com',
      role: 'RECEPTIONIST',
    });
  });

  it('saves the chosen password, marks the email verified and is audited', async () => {
    const res = await publicPost('/auth/setup-account', {
      token: TOKEN,
      password: 'green tea at four on sunday',
    });
    expect(res.status).toBe(200);
    expect(prisma.tx.user.updateMany).toHaveBeenCalledWith({
      where: { id: 30, passwordHash: null, isActive: true },
      data: { passwordHash: 'new-bcrypt-hash', emailVerifiedAt: expect.any(Date) },
    });
    expect(auditActions()).toEqual(['ACCOUNT_SETUP_COMPLETED']);
  });

  it.each([
    ['used', link({ usedAt: new Date() })],
    ['expired', link({ expiresAt: new Date(Date.now() - 1000) })],
    ['a reset link', link({ purpose: 'PASSWORD_RESET' })],
    [
      'for an account that already has a password',
      link({ user: { ...link().user, passwordHash: 'x' } }),
    ],
    ['for a deactivated account', link({ user: { ...link().user, isActive: false } })],
  ])('refuses a link that is %s', async (_, row) => {
    prisma.accountToken.findUnique.mockResolvedValue(row);
    const res = await publicPost('/auth/setup-account', {
      token: TOKEN,
      password: 'green tea at four on sunday',
    });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('LINK_INVALID');
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('applies the password rules before using the link', async () => {
    const res = await publicPost('/auth/setup-account', {
      token: TOKEN,
      password: 'ishara drinks green tea',
    });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });
});
