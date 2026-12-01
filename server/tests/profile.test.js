// The patient's own profile (CC-50, UC-10; CC-5 FR-PPROF-02 to 07, CC-9 PRV-03).
// The database is a fake; the session cookie is made like login's.
const request = require('supertest');
const jwt = require('jsonwebtoken');

jest.mock('../src/lib/prisma', () => {
  const tx = {
    user: { findUnique: jest.fn(), update: jest.fn() },
    patient: { update: jest.fn() },
    auditLog: { create: jest.fn() },
  };
  return {
    userSession: { findUnique: jest.fn(), update: jest.fn() },
    user: { findUnique: jest.fn() },
    clinic: { findFirst: jest.fn() },
    consultationType: { findFirst: jest.fn() },
    auditLog: { create: jest.fn() },
    $transaction: jest.fn((work) => work(tx)),
    tx,
  };
});

const app = require('../src/app');
const prisma = require('../src/lib/prisma');

const USER_ID = 30;
const PATIENT_ID = 12;
const cookie = `cc_session=${jwt.sign({ sid: 'patient-session', sub: String(USER_ID) }, process.env.JWT_SECRET, { algorithm: 'HS256', issuer: 'chronocare-api', audience: 'chronocare-web', expiresIn: 3600 })}`;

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
      receptionistClinics: [],
    },
  });
}

// The user row as profile.service selects it.
const PROFILE_ROW = {
  fullName: 'Kasun Silva',
  email: 'kasun@example.com',
  remindersEnabled: true,
  emailCopyEnabled: false,
  patient: {
    nicNumber: '199012345678',
    passportNumber: null,
    mobileNumber: '0771234567',
    address: 'Fictional test address 12, Colombo',
    preferredClinicId: 1,
    preferredConsultationTypeId: null,
    preferredContactMethod: 'EMAIL',
  },
};

const api = (method, body) => {
  const r = request(app)[method]('/api/users/me').set('Cookie', cookie);
  if (method !== 'get') r.set('X-ChronoCare-Request', '1');
  return body ? r.send(body) : r;
};

beforeEach(() => {
  jest.clearAllMocks();
  loggedInAs('PATIENT');
  prisma.user.findUnique.mockResolvedValue(PROFILE_ROW);
  prisma.tx.user.findUnique.mockResolvedValue(PROFILE_ROW);
  prisma.clinic.findFirst.mockResolvedValue({ id: 2 });
  prisma.consultationType.findFirst.mockResolvedValue({ id: 1 });
});

describe('GET /api/users/me', () => {
  it('TC-PPROF-02 returns the logged-in patient’s own profile (FR-PPROF-02)', async () => {
    const res = await api('get');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      fullName: 'Kasun Silva',
      email: 'kasun@example.com',
      nicNumber: '199012345678',
      passportNumber: null,
      mobileNumber: '0771234567',
      address: 'Fictional test address 12, Colombo',
      preferredClinicId: 1,
      preferredConsultationTypeId: null,
      preferredContactMethod: 'EMAIL',
      remindersEnabled: true,
      emailCopyEnabled: false,
    });
  });

  it('reads only the user from the session, never one from the request (FR-RBAC-06)', async () => {
    await request(app).get('/api/users/me?id=1').set('Cookie', cookie);

    expect(prisma.user.findUnique.mock.calls[0][0].where).toEqual({ id: USER_ID });
  });

  it('needs a login', async () => {
    const res = await request(app).get('/api/users/me');
    expect(res.status).toBe(401);
  });

  it('is for patients only', async () => {
    loggedInAs('DOCTOR');
    const res = await api('get');
    expect(res.status).toBe(403);
  });
});

describe('PATCH /api/users/me', () => {
  const CHANGES = {
    fullName: '  Kasun Perera ',
    mobileNumber: '077 765-4321',
    address: '',
    preferredClinicId: 2,
    preferredConsultationTypeId: 1,
    preferredContactMethod: 'SMS',
    remindersEnabled: false,
    emailCopyEnabled: true,
  };

  it('TC-PPROF-03 TC-PPROF-04 TC-PPROF-06 saves name, contact details, preferences and notification settings (FR-PPROF-03, 04, 06)', async () => {
    const res = await api('patch', CHANGES);

    expect(res.status).toBe(200);
    expect(res.body.message).toBe('Your profile changes were saved.');
    expect(prisma.tx.user.update).toHaveBeenCalledWith({
      where: { id: USER_ID },
      data: { fullName: 'Kasun Perera', remindersEnabled: false, emailCopyEnabled: true },
    });
    expect(prisma.tx.patient.update).toHaveBeenCalledWith({
      where: { userId: USER_ID },
      data: {
        mobileNumber: '0777654321',
        address: null,
        preferredClinicId: 2,
        preferredConsultationTypeId: 1,
        preferredContactMethod: 'SMS',
      },
    });
  });

  it('can clear a preference', async () => {
    const res = await api('patch', { preferredClinicId: null });

    expect(res.status).toBe(200);
    expect(prisma.tx.patient.update.mock.calls[0][0].data).toEqual({ preferredClinicId: null });
    expect(prisma.clinic.findFirst).not.toHaveBeenCalled();
  });

  it('audits the change without storing any of the values (PRV-03, SEC-LOG-03)', async () => {
    await api('patch', CHANGES);

    expect(prisma.tx.auditLog.create).toHaveBeenCalledWith({
      data: {
        userId: USER_ID,
        action: 'PROFILE_UPDATED',
        recordType: 'Patient',
        recordId: String(PATIENT_ID),
        ipAddress: expect.anything(),
      },
    });
    expect(JSON.stringify(prisma.tx.auditLog.create.mock.calls)).not.toContain('Kasun');
  });

  it.each([
    ['email', { email: 'new@example.com' }],
    ['NIC', { nicNumber: '200012345678' }],
    ['passport', { passportNumber: 'N1234567' }],
    ['role', { role: 'ADMIN' }],
  ])(
    'TC-PPROF-07 refuses to change the %s and saves nothing (FR-PPROF-07)',
    async (_name, body) => {
      const res = await api('patch', { fullName: 'Kasun Perera', ...body });

      expect(res.status).toBe(400);
      expect(prisma.$transaction).not.toHaveBeenCalled();
    },
  );

  it('TC-PPROF-05 shows a message for each wrong field and saves nothing (FR-PPROF-05)', async () => {
    const res = await api('patch', { fullName: 'K', mobileNumber: '12345' });

    expect(res.status).toBe(400);
    expect(res.body.error.fields.fullName).toEqual(['Enter your full name']);
    expect(res.body.error.fields.mobileNumber).toEqual(['Enter a mobile number like 0771234567']);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('refuses a clinic that does not exist or is inactive', async () => {
    prisma.clinic.findFirst.mockResolvedValue(null);

    const res = await api('patch', { preferredClinicId: 999 });

    expect(res.status).toBe(400);
    expect(res.body.error.fields.preferredClinicId).toEqual(['Choose a clinic from the list.']);
    expect(prisma.clinic.findFirst.mock.calls[0][0].where).toEqual({ id: 999, isActive: true });
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('refuses an inactive consultation type', async () => {
    prisma.consultationType.findFirst.mockResolvedValue(null);

    const res = await api('patch', { preferredConsultationTypeId: 9 });

    expect(res.status).toBe(400);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  // Review of PR #69: a preference that was valid when saved, and is later deactivated by an
  // administrator, must not block the patient's other changes.
  it('still saves other changes when the saved preferred clinic is now inactive', async () => {
    prisma.clinic.findFirst.mockResolvedValue(null); // clinic 1 has been deactivated

    // The page sends every field, so the saved clinic ID (1) comes back unchanged.
    const res = await api('patch', { mobileNumber: '0777654321', preferredClinicId: 1 });

    expect(res.status).toBe(200);
    expect(prisma.clinic.findFirst).not.toHaveBeenCalled();
    expect(prisma.tx.patient.update.mock.calls[0][0].data).toEqual({
      mobileNumber: '0777654321',
      preferredClinicId: 1,
    });
  });

  it('still saves other changes when the saved consultation type is now inactive', async () => {
    prisma.tx.user.findUnique.mockResolvedValue(PROFILE_ROW);
    prisma.user.findUnique.mockResolvedValue({
      ...PROFILE_ROW,
      patient: { ...PROFILE_ROW.patient, preferredConsultationTypeId: 2 },
    });
    prisma.consultationType.findFirst.mockResolvedValue(null); // type 2 has been deactivated

    const res = await api('patch', { fullName: 'Kasun Perera', preferredConsultationTypeId: 2 });

    expect(res.status).toBe(200);
    expect(prisma.consultationType.findFirst).not.toHaveBeenCalled();
  });

  it('still refuses changing TO an inactive clinic', async () => {
    prisma.clinic.findFirst.mockResolvedValue(null);

    const res = await api('patch', { mobileNumber: '0777654321', preferredClinicId: 3 });

    expect(res.status).toBe(400);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('gives a clear message when the name is not text', async () => {
    const res = await api('patch', { fullName: 5 });

    expect(res.status).toBe(400);
    expect(res.body.error.fields.fullName).toEqual(['Enter your full name']);
  });

  it('refuses an empty change', async () => {
    const res = await api('patch', {});
    expect(res.status).toBe(400);
  });

  it('only ever changes the logged-in patient’s own rows', async () => {
    await api('patch', { fullName: 'Kasun Perera', mobileNumber: '0771234567' });

    expect(prisma.tx.user.update.mock.calls[0][0].where).toEqual({ id: USER_ID });
    expect(prisma.tx.patient.update.mock.calls[0][0].where).toEqual({ userId: USER_ID });
  });

  it('is for patients only', async () => {
    loggedInAs('RECEPTIONIST');
    const res = await api('patch', { fullName: 'Someone Else' });
    expect(res.status).toBe(403);
  });
});
