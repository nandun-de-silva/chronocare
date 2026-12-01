// Healthcare service management (CC-46, UC-41; CC-6 FR-ADM-10 to 12). The database is a
// fake; the session cookie is made like login's.
const request = require('supertest');
const jwt = require('jsonwebtoken');

jest.mock('../src/lib/prisma', () => {
  const tx = {
    service: { create: jest.fn(), update: jest.fn() },
    doctorService: { deleteMany: jest.fn(), createMany: jest.fn() },
    appointment: { count: jest.fn() },
    auditLog: { create: jest.fn() },
    $queryRaw: jest.fn(),
  };
  return {
    userSession: { findUnique: jest.fn(), update: jest.fn(), updateMany: jest.fn() },
    service: { findUnique: jest.fn(), findMany: jest.fn() },
    specialisation: { count: jest.fn(), findMany: jest.fn() },
    doctor: { count: jest.fn(), findMany: jest.fn() },
    appointment: { count: jest.fn(), findMany: jest.fn() },
    auditLog: { create: jest.fn() },
    $transaction: jest.fn((work) => work(tx)),
    tx,
  };
});
jest.mock('../src/lib/mailer', () => ({ sendMail: jest.fn() }));

const app = require('../src/app');
const prisma = require('../src/lib/prisma');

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

// A service row as admin-services.service selects it.
function serviceRow(overrides = {}) {
  const doctor = (id, fullName, isActive, clinic) => ({
    doctor: { id, isActive, user: { fullName }, clinics: [{ clinic }] },
  });
  return {
    id: 3,
    name: 'Heart Assessment',
    description: 'Assessment of the heart.',
    usualDuration: 30,
    isActive: true,
    createdAt: new Date(),
    specialisation: { id: 1, name: 'Cardiology', isActive: true },
    doctors: [
      doctor(5, 'Nimal Perera', true, { id: 1, name: 'Colombo' }),
      doctor(6, 'Sunil Dias', false, { id: 2, name: 'Kandy' }),
    ],
    ...overrides,
  };
}

const NEW_SERVICE = {
  name: 'Cardiac Rehab Review',
  description: 'Review after a heart procedure.',
  specialisationId: 1,
  usualDuration: 45,
};

const api = (method, path, body) => {
  const r = request(app)[method](`/api${path}`).set('Cookie', cookie);
  if (method !== 'get') r.set('X-ChronoCare-Request', '1');
  return body ? r.send(body) : r;
};
const auditActions = () => prisma.tx.auditLog.create.mock.calls.map((c) => c[0].data.action);

beforeEach(() => {
  jest.clearAllMocks();
  loggedInAs('ADMIN');
  prisma.service.findUnique.mockResolvedValue(serviceRow());
  prisma.specialisation.count.mockResolvedValue(1);
  prisma.doctor.count.mockImplementation(async ({ where }) => where.id.in.length);
  prisma.appointment.count.mockResolvedValue(0);
  prisma.tx.appointment.count.mockResolvedValue(0);
  prisma.tx.service.create.mockResolvedValue({ id: 3 });
  prisma.tx.$queryRaw.mockResolvedValue([{ id: 3 }]);
});

describe('only administrators', () => {
  it.each(['PATIENT', 'DOCTOR', 'RECEPTIONIST'])('TC-RBAC-09 %s gets 403', async (role) => {
    loggedInAs(role);
    const answers = await Promise.all([
      api('get', '/admin/services'),
      api('post', '/admin/services', NEW_SERVICE),
      api('patch', '/admin/services/3', { usualDuration: 20 }),
      api('post', '/admin/services/3/deactivate'),
    ]);
    expect(answers.map((r) => r.status)).toEqual([403, 403, 403, 403]);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });
});

describe('list and view (FR-ADM-11)', () => {
  it('TC-ADM-11 filters by status and shows the clinics where an active doctor offers it', async () => {
    prisma.service.findMany.mockResolvedValue([serviceRow()]);

    const res = await api('get', '/admin/services?status=DEACTIVATED&search=heart');

    expect(res.status).toBe(200);
    expect(prisma.service.findMany.mock.calls[0][0].where.AND).toEqual([
      { name: { contains: 'heart' } },
      { isActive: false },
    ]);
    expect(res.body[0]).toMatchObject({ status: 'ACTIVE', clinics: [{ id: 1, name: 'Colombo' }] });
    expect(res.body[0].doctors.map((d) => d.fullName)).toEqual(['Nimal Perera', 'Sunil Dias']);
  });

  it('TC-ADM-11 404 for an unknown service', async () => {
    prisma.service.findUnique.mockResolvedValue(null);
    expect((await api('get', '/admin/services/99')).status).toBe(404);
    expect((await api('get', '/admin/services/x')).status).toBe(404);
  });
});

describe('add and update (FR-ADM-10, FR-ADM-11)', () => {
  it('TC-ADM-10 names every missing field', async () => {
    const res = await api('post', '/admin/services', {});
    expect(res.status).toBe(400);
    expect(Object.keys(res.body.error.fields).sort()).toEqual([
      'description',
      'name',
      'specialisationId',
      'usualDuration',
    ]);
  });

  it('TC-ADM-10 refuses a length that is not whole minutes from 5 to 240', async () => {
    for (const usualDuration of [0, 2.5, 241]) {
      const res = await api('post', '/admin/services', { ...NEW_SERVICE, usualDuration });
      expect(res.body.error.fields).toHaveProperty('usualDuration');
    }
  });

  it('TC-ADM-10 refuses a name that already exists', async () => {
    prisma.tx.service.create.mockRejectedValue(Object.assign(new Error('dup'), { code: 'P2002' }));
    const res = await api('post', '/admin/services', NEW_SERVICE);
    expect(res.status).toBe(409);
    expect(res.body.error.fields.name[0]).toContain('already exists');
  });

  it('TC-ADM-10 refuses a deactivated specialisation', async () => {
    prisma.specialisation.count.mockResolvedValue(0);
    const res = await api('post', '/admin/services', NEW_SERVICE);
    expect(res.body.error.fields).toHaveProperty('specialisationId');
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('TC-ADM-10 saves the service and SERVICE_CREATED in one transaction', async () => {
    const res = await api('post', '/admin/services', NEW_SERVICE);
    expect(res.status).toBe(201);
    expect(prisma.tx.service.create).toHaveBeenCalledWith({
      data: NEW_SERVICE,
      select: { id: true },
    });
    expect(auditActions()).toEqual(['SERVICE_CREATED']);
  });

  it('TC-ADM-11 update changes only what was sent', async () => {
    await api('patch', '/admin/services/3', { usualDuration: 20 });
    expect(prisma.tx.service.update).toHaveBeenCalledWith({
      where: { id: 3 },
      data: { usualDuration: 20 },
    });
    expect(auditActions()).toEqual(['SERVICE_UPDATED']);
  });

  it('TC-ADM-11 sets which doctors offer it; a new doctor must be active', async () => {
    await api('put', '/admin/services/3/doctors', { doctorIds: [5, 8] });
    expect(prisma.doctor.count.mock.calls[0][0].where.id).toEqual({ in: [8] }); // 5 already linked
    expect(prisma.tx.doctorService.deleteMany).toHaveBeenCalledWith({
      where: { serviceId: 3, doctorId: { notIn: [5, 8] } },
    });
    expect(auditActions()).toEqual(['SERVICE_DOCTORS_CHANGED']);

    prisma.doctor.count.mockResolvedValue(0);
    const res = await api('put', '/admin/services/3/doctors', { doctorIds: [9] });
    expect(res.status).toBe(400);
  });
});

describe('deactivate and reactivate (FR-ADM-12, FR-ADM-08)', () => {
  it('TC-ADM-12 refuses while future appointments remain, after locking the service row', async () => {
    prisma.tx.appointment.count.mockResolvedValue(4);

    const res = await api('post', '/admin/services/3/deactivate');

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('FUTURE_APPOINTMENTS');
    expect(prisma.tx.$queryRaw).toHaveBeenCalledTimes(1);
    expect(prisma.tx.service.update).not.toHaveBeenCalled();
    expect(prisma.tx.appointment.count.mock.calls[0][0].where.serviceId).toBe(3);
  });

  it('TC-ADM-12 deactivates with SERVICE_DEACTIVATED when none remain, and reactivates', async () => {
    prisma.service.findUnique
      .mockResolvedValueOnce(serviceRow())
      .mockResolvedValue(serviceRow({ isActive: false }));
    const res = await api('post', '/admin/services/3/deactivate');
    expect(res.body.status).toBe('DEACTIVATED');
    expect(prisma.tx.service.update).toHaveBeenCalledWith({
      where: { id: 3 },
      data: { isActive: false },
    });

    await api('post', '/admin/services/3/reactivate');
    expect(prisma.tx.service.update).toHaveBeenLastCalledWith({
      where: { id: 3 },
      data: { isActive: true },
    });
    expect(auditActions()).toEqual(['SERVICE_DEACTIVATED', 'SERVICE_REACTIVATED']);
  });

  it('TC-ADM-12 lists the affected appointments of the service', async () => {
    prisma.appointment.findMany.mockResolvedValue([]);
    const res = await api('get', '/admin/services/3/affected-appointments');
    expect(res.status).toBe(200);
    expect(prisma.appointment.findMany.mock.calls[0][0].where.serviceId).toBe(3);
  });
});
