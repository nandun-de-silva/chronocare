// Doctor management (CC-45, UC-39), affected appointments (UC-40) and the specialisation
// and consultation-type lists (UC-43). The database and the mail server are fakes; the
// session cookie is made like login's.
const request = require('supertest');
const jwt = require('jsonwebtoken');

jest.mock('../src/lib/prisma', () => {
  const tx = {
    role: { findUniqueOrThrow: jest.fn() },
    user: { create: jest.fn(), update: jest.fn() },
    doctor: { create: jest.fn(), update: jest.fn() },
    doctorClinic: { deleteMany: jest.fn(), createMany: jest.fn() },
    doctorService: { deleteMany: jest.fn(), createMany: jest.fn() },
    doctorConsultationType: { deleteMany: jest.fn(), createMany: jest.fn() },
    userSession: { updateMany: jest.fn() },
    accountToken: { updateMany: jest.fn(), create: jest.fn() },
    appointment: { findUnique: jest.fn(), updateMany: jest.fn(), count: jest.fn() },
    slotAllocation: { deleteMany: jest.fn(), create: jest.fn() },
    appointmentStatusHistory: { create: jest.fn() },
    timeSlot: { findMany: jest.fn() },
    notification: { create: jest.fn() },
    specialisation: { create: jest.fn(), update: jest.fn() },
    consultationType: { create: jest.fn(), update: jest.fn() },
    auditLog: { create: jest.fn() },
    $queryRaw: jest.fn(),
  };
  return {
    userSession: { findUnique: jest.fn(), update: jest.fn(), updateMany: jest.fn() },
    user: { findUnique: jest.fn() },
    doctor: { findUnique: jest.fn(), findMany: jest.fn(), count: jest.fn() },
    clinic: { count: jest.fn(), findMany: jest.fn() },
    service: { count: jest.fn(), findMany: jest.fn() },
    specialisation: { count: jest.fn(), findMany: jest.fn(), findUnique: jest.fn() },
    consultationType: { count: jest.fn(), findMany: jest.fn(), findUnique: jest.fn() },
    appointment: { findUnique: jest.fn(), findMany: jest.fn(), count: jest.fn() },
    timeSlot: { findMany: jest.fn() },
    // The queued-email sender (CC-53) reads PENDING email rows after the answer; none here.
    notification: {
      create: jest.fn(),
      update: jest.fn(),
      findMany: jest.fn(async () => []),
      updateMany: jest.fn(),
    },
    auditLog: { create: jest.fn() },
    $transaction: jest.fn((work) => work(tx)),
    tx,
  };
});
jest.mock('../src/lib/mailer', () => ({ sendMail: jest.fn() }));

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

// A doctor row as admin-doctors.service selects it.
function doctorRow(overrides = {}) {
  return {
    id: 5,
    slmcNumber: 'SLMC-12345',
    mobileNumber: '0771234567',
    isActive: true,
    createdAt: new Date(),
    specialisation: { id: 1, name: 'Cardiology' },
    clinics: [{ clinic: { id: 1, name: 'Colombo' } }],
    services: [{ service: { id: 3, name: 'Heart Assessment' } }],
    consultationTypes: [{ consultationType: { id: 1, name: 'In-person' } }],
    user: {
      id: 40,
      fullName: 'Nimal Perera',
      email: 'nimal@example.com',
      isActive: true,
      passwordHash: 'some-hash',
      lockedUntil: null,
    },
    ...overrides,
  };
}

// An appointment row as affected-appointments.service selects it.
function appointmentRow(overrides = {}) {
  const person = (id, fullName) => ({ id, fullName, email: `${id}@example.com` });
  return {
    id: 300,
    reference: 'CC-2026-000300',
    status: 'Confirmed',
    timeSlotId: 900,
    serviceNameSnapshot: 'Heart Assessment',
    patient: { user: person(60, 'Kamala Silva') },
    lastTimeSlot: {
      startsAt: new Date(Date.now() + 86400000),
      endsAt: new Date(Date.now() + 86400000 + 1800000),
      session: {
        clinic: { id: 1, name: 'Colombo' },
        doctor: { id: 5, specialisationId: 1, user: person(40, 'Nimal Perera') },
      },
    },
    ...overrides,
  };
}

const NEW_DOCTOR = {
  fullName: 'Nimal Perera',
  email: 'Nimal@Example.com',
  mobileNumber: '077 123 4567',
  slmcNumber: 'slmc-12345',
  specialisationId: 1,
  clinicIds: [1, 2],
  serviceIds: [3],
  consultationTypeIds: [1],
};

const api = (method, path, body) => {
  const r = request(app)[method](`/api${path}`).set('Cookie', cookie);
  if (method !== 'get') r.set('X-ChronoCare-Request', '1');
  return body ? r.send(body) : r;
};
const afterAnswer = () => new Promise((resolve) => setImmediate(resolve));
const notificationRows = () => prisma.tx.notification.create.mock.calls.map((c) => c[0].data);
const auditActions = () => prisma.tx.auditLog.create.mock.calls.map((c) => c[0].data.action);
const countActive = async ({ where }) => where.id.in.length; // every id sent is active

beforeEach(() => {
  jest.clearAllMocks();
  loggedInAs('ADMIN');
  sendMail.mockResolvedValue();
  for (const model of ['clinic', 'service', 'specialisation', 'consultationType']) {
    prisma[model].count.mockImplementation(countActive);
  }
  prisma.user.findUnique.mockResolvedValue(null); // email not used yet
  prisma.doctor.findUnique.mockImplementation(async ({ where }) =>
    where.slmcNumber ? null : doctorRow(),
  );
  prisma.appointment.count.mockResolvedValue(0);
  prisma.tx.appointment.count.mockResolvedValue(0);
  prisma.tx.role.findUniqueOrThrow.mockResolvedValue({ id: 2 });
  prisma.tx.user.create.mockResolvedValue({ id: 40 });
  prisma.tx.doctor.create.mockResolvedValue({ id: 5 });
  prisma.tx.accountToken.updateMany.mockResolvedValue({ count: 0 });
  prisma.tx.$queryRaw.mockResolvedValue([{ id: 5, isActive: 1 }]);
  prisma.tx.appointment.updateMany.mockResolvedValue({ count: 1 });
  prisma.tx.notification.create.mockImplementation(async () => ({ id: 1 }));
});

describe('only administrators', () => {
  it.each(['PATIENT', 'DOCTOR', 'RECEPTIONIST'])(
    'TC-RBAC-09 %s gets 403 on every doctor route',
    async (role) => {
      loggedInAs(role);
      const answers = await Promise.all([
        api('get', '/admin/doctors'),
        api('post', '/admin/doctors', NEW_DOCTOR),
        api('patch', '/admin/doctors/5', { mobileNumber: '0771234567' }),
        api('post', '/admin/doctors/5/deactivate'),
        api('post', '/admin/appointments/300/cancel', { expectedStatus: 'Confirmed' }),
        api('post', '/admin/specialisations', { name: 'Neurology' }),
      ]);
      expect(answers.map((r) => r.status)).toEqual([403, 403, 403, 403, 403, 403]);
      expect(prisma.$transaction).not.toHaveBeenCalled();
    },
  );
});

describe('list and view (FR-ADM-05, FR-ADM-06)', () => {
  it('TC-ADM-06 searches and filters by specialisation, clinic and status, 20 per page', async () => {
    prisma.doctor.count.mockResolvedValue(1);
    prisma.doctor.findMany.mockResolvedValue([doctorRow({ isActive: false })]);

    const res = await api(
      'get',
      '/admin/doctors?search=nim&specialisationId=1&clinicId=2&status=DEACTIVATED',
    );

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ total: 1, page: 1, pageSize: 20 });
    expect(res.body.doctors[0]).toMatchObject({ fullName: 'Nimal Perera', status: 'DEACTIVATED' });
    expect(res.body.doctors[0]).not.toHaveProperty('passwordHash');
    const { where, take } = prisma.doctor.findMany.mock.calls[0][0];
    expect(take).toBe(20);
    expect(where.AND).toEqual(
      expect.arrayContaining([
        { specialisationId: 1 },
        { clinics: { some: { clinicId: 2 } } },
        { OR: [{ isActive: false }, { user: { isActive: false } }] },
      ]),
    );
  });

  it('TC-ADM-06 shows a doctor with the number of future appointments, and 404 for a wrong id', async () => {
    prisma.appointment.count.mockResolvedValue(3);
    const res = await api('get', '/admin/doctors/5');
    expect(res.body).toMatchObject({ status: 'ACTIVE', futureAppointments: 3 });

    expect((await api('get', '/admin/doctors/abc')).status).toBe(404);
    prisma.doctor.findUnique.mockResolvedValue(null);
    expect((await api('get', '/admin/doctors/999')).status).toBe(404);
  });
});

describe('add a doctor (FR-ADM-01 to 04, UC-39 main flow)', () => {
  it('TC-ADM-01 names every missing field', async () => {
    const res = await api('post', '/admin/doctors', {});

    expect(res.status).toBe(400);
    expect(Object.keys(res.body.error.fields).sort()).toEqual(
      ['clinicIds', 'email', 'fullName', 'mobileNumber', 'slmcNumber', 'specialisationId'].sort(),
    );
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('TC-ADM-01 TC-ADM-02 refuses a wrong mobile number, no clinic, and a password field', async () => {
    const res = await api('post', '/admin/doctors', {
      ...NEW_DOCTOR,
      mobileNumber: '12345',
      clinicIds: [],
    });
    expect(res.body.error.fields).toHaveProperty('mobileNumber');
    expect(res.body.error.fields).toHaveProperty('clinicIds');

    const withPassword = await api('post', '/admin/doctors', { ...NEW_DOCTOR, password: 'x' });
    expect(withPassword.status).toBe(400);
  });

  it('TC-ADM-01 refuses an SLMC number already used by another doctor', async () => {
    prisma.doctor.findUnique.mockImplementation(async ({ where }) =>
      where.slmcNumber === 'SLMC-12345' ? { id: 8 } : null,
    );

    const res = await api('post', '/admin/doctors', NEW_DOCTOR);

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('SLMC_TAKEN');
    expect(res.body.error.fields).toHaveProperty('slmcNumber');
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('TC-ADM-01 refuses an email address already used by another account', async () => {
    prisma.user.findUnique.mockResolvedValue({ id: 12 });
    const res = await api('post', '/admin/doctors', NEW_DOCTOR);
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EMAIL_TAKEN');
  });

  it('TC-ADM-01 turns a unique-index clash at the same moment into the same 409', async () => {
    prisma.tx.doctor.create.mockRejectedValue(
      Object.assign(new Error('dup'), { code: 'P2002', meta: { target: 'Doctor_slmcNumber_key' } }),
    );
    const res = await api('post', '/admin/doctors', NEW_DOCTOR);
    expect(res.body.error.code).toBe('SLMC_TAKEN');
  });

  it('TC-ADM-02 TC-ADM-03 refuses a deactivated clinic, service or consultation type', async () => {
    prisma.service.count.mockResolvedValue(0);
    const res = await api('post', '/admin/doctors', NEW_DOCTOR);
    expect(res.status).toBe(400);
    expect(res.body.error.fields).toHaveProperty('serviceIds');
  });

  it('TC-ADM-01 TC-ADM-02 TC-ADM-03 TC-ADM-04 creates the doctor, the Doctor account with NO password, the links, the setup token and the audit row in one transaction, then emails the setup link', async () => {
    const res = await api('post', '/admin/doctors', NEW_DOCTOR);
    await afterAnswer();

    expect(res.status).toBe(201);
    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(prisma.tx.user.create).toHaveBeenCalledWith({
      data: {
        roleId: 2,
        fullName: 'Nimal Perera',
        email: 'nimal@example.com',
        passwordHash: null,
      },
      select: { id: true },
    });
    expect(prisma.tx.doctor.create.mock.calls[0][0].data).toEqual({
      userId: 40,
      specialisationId: 1,
      slmcNumber: 'SLMC-12345',
      mobileNumber: '0771234567',
    });
    expect(prisma.tx.doctorClinic.createMany.mock.calls[0][0].data).toEqual([
      { doctorId: 5, clinicId: 1 },
      { doctorId: 5, clinicId: 2 },
    ]);
    expect(prisma.tx.accountToken.create.mock.calls[0][0].data).toMatchObject({
      userId: 40,
      purpose: 'ACCOUNT_SETUP',
    });
    expect(auditActions()).toEqual(['ACCOUNT_CREATED']);
    expect(sendMail).toHaveBeenCalledTimes(1);
    expect(sendMail.mock.calls[0][0]).toMatchObject({
      to: 'nimal@example.com',
      subject: 'Set up your ChronoCare account',
    });
  });

  it('TC-ADM-04 sends no email when the transaction fails', async () => {
    prisma.tx.auditLog.create.mockRejectedValueOnce(new Error('audit down'));
    const res = await api('post', '/admin/doctors', NEW_DOCTOR);
    await afterAnswer();
    expect(res.status).toBe(500);
    expect(sendMail).not.toHaveBeenCalled();
  });

  it('CC-129 saves the name without a typed "Dr" title', async () => {
    const res = await api('post', '/admin/doctors', {
      ...NEW_DOCTOR,
      fullName: 'Dr. Nimal Perera',
    });
    await afterAnswer();
    expect(res.status).toBe(201);
    expect(prisma.tx.user.create.mock.calls[0][0].data.fullName).toBe('Nimal Perera');
  });
});

describe('update a doctor (FR-ADM-05)', () => {
  it('TC-ADM-05 changes only what was sent, replaces the links and writes DOCTOR_UPDATED', async () => {
    const res = await api('patch', '/admin/doctors/5', {
      mobileNumber: '0712223334',
      clinicIds: [2],
    });

    expect(res.status).toBe(200);
    expect(prisma.tx.doctor.update).toHaveBeenCalledWith({
      where: { id: 5 },
      data: { mobileNumber: '0712223334' },
    });
    expect(prisma.tx.user.update).not.toHaveBeenCalled();
    expect(prisma.tx.doctorClinic.deleteMany).toHaveBeenCalledWith({
      where: { doctorId: 5, clinicId: { notIn: [2] } },
    });
    expect(prisma.tx.doctorService.deleteMany).not.toHaveBeenCalled();
    expect(auditActions()).toEqual(['DOCTOR_UPDATED']);
  });

  it('TC-ADM-05 a new email address must be verified again', async () => {
    await api('patch', '/admin/doctors/5', { email: 'new@example.com' });
    expect(prisma.tx.user.update).toHaveBeenCalledWith({
      where: { id: 40 },
      data: { email: 'new@example.com', emailVerifiedAt: null },
    });
  });

  it('TC-ADM-05 keeps a service the doctor already has even if it was deactivated later', async () => {
    prisma.service.count.mockResolvedValue(0); // nothing NEW is active
    const res = await api('put', '/admin/doctors/5/services', { serviceIds: [3] });
    expect(res.status).toBe(200);
    expect(prisma.service.count).not.toHaveBeenCalled(); // 3 is already linked
  });
});

describe('deactivate and reactivate (FR-ADM-07, FR-ADM-08, UC-39 1b)', () => {
  it('TC-ADM-07 TC-ADM-08 refuses while future appointments remain, after locking the doctor row', async () => {
    prisma.tx.appointment.count.mockResolvedValue(2);

    const res = await api('post', '/admin/doctors/5/deactivate');

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('FUTURE_APPOINTMENTS');
    expect(res.body.error.message).toContain('2 future appointment');
    expect(prisma.tx.$queryRaw).toHaveBeenCalledTimes(1); // SELECT ... FOR UPDATE first
    expect(prisma.tx.doctor.update).not.toHaveBeenCalled();
    const { where } = prisma.tx.appointment.count.mock.calls[0][0];
    expect(where.status).toEqual({ in: ['Confirmed', 'Rescheduled'] });
    expect(where.lastTimeSlot.session).toEqual({ doctorId: 5 });
  });

  it('TC-ADM-07 deactivates the doctor AND the account, ends sessions and links, in one transaction', async () => {
    prisma.doctor.findUnique
      .mockResolvedValueOnce(doctorRow())
      .mockResolvedValue(doctorRow({ isActive: false }));

    const res = await api('post', '/admin/doctors/5/deactivate');

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('DEACTIVATED');
    expect(prisma.tx.doctor.update).toHaveBeenCalledWith({
      where: { id: 5 },
      data: { isActive: false },
    });
    expect(prisma.tx.user.update).toHaveBeenCalledWith({
      where: { id: 40 },
      data: { isActive: false },
    });
    expect(prisma.tx.userSession.updateMany).toHaveBeenCalledWith({
      where: { userId: 40, revokedAt: null },
      data: { revokedAt: expect.any(Date) },
    });
    expect(prisma.tx.accountToken.updateMany).toHaveBeenCalled();
    expect(auditActions()).toEqual(['ACCOUNT_DEACTIVATED']);
  });

  it('TC-ADM-07 reactivates both; cancelled appointments are not touched', async () => {
    prisma.doctor.findUnique.mockResolvedValue(doctorRow({ isActive: false }));
    await api('post', '/admin/doctors/5/reactivate');
    expect(prisma.tx.doctor.update).toHaveBeenCalledWith({
      where: { id: 5 },
      data: { isActive: true },
    });
    expect(prisma.tx.user.update).toHaveBeenCalledWith({
      where: { id: 40 },
      data: { isActive: true },
    });
    expect(prisma.tx.appointment.updateMany).not.toHaveBeenCalled();
    expect(auditActions()).toEqual(['ACCOUNT_REACTIVATED']);
  });
});

describe('affected appointments (UC-40, FR-ADM-08)', () => {
  it('TC-ADM-08 lists future appointments with the patient name only', async () => {
    prisma.appointment.findMany.mockResolvedValue([appointmentRow()]);
    const res = await api('get', '/admin/doctors/5/affected-appointments');
    expect(res.body[0]).toMatchObject({
      reference: 'CC-2026-000300',
      patientName: 'Kamala Silva',
      clinic: { name: 'Colombo' },
    });
    expect(JSON.stringify(res.body)).not.toContain('60@example.com');
  });

  it('TC-ADM-08 cancel: status, who cancelled, reason, slot freed, history, audit and two emails', async () => {
    prisma.tx.appointment.findUnique.mockResolvedValue(appointmentRow());

    const res = await api('post', '/admin/appointments/300/cancel', {
      expectedStatus: 'Confirmed',
    });
    await afterAnswer();

    expect(res.status).toBe(200);
    expect(prisma.tx.appointment.updateMany).toHaveBeenCalledWith({
      where: { id: 300, status: 'Confirmed' },
      data: expect.objectContaining({
        status: 'Cancelled',
        cancellationSource: 'ADMIN',
        cancelledByUserId: ADMIN_ID,
        cancellationReason: 'Cancelled by clinic',
      }),
    });
    expect(prisma.tx.slotAllocation.deleteMany).toHaveBeenCalledWith({
      where: { appointmentId: 300 },
    });
    expect(prisma.tx.appointmentStatusHistory.create.mock.calls[0][0].data).toMatchObject({
      previousStatus: 'Confirmed',
      newStatus: 'Cancelled',
      previousTimeSlotId: 900,
    });
    expect(auditActions()).toEqual(['APPOINTMENT_CANCELLED']);
    // CC-53: an in-app notification and a queued email copy for the patient and the doctor.
    const rows = notificationRows();
    expect(rows.map((r) => `${r.userId} ${r.channel}`).sort()).toEqual([
      '40 EMAIL',
      '40 IN_APP',
      '60 EMAIL',
      '60 IN_APP',
    ]);
    // No medical details in any notification (PRV-06).
    for (const r of rows) expect(r.message).not.toContain('Heart Assessment');
  });

  it('TC-ADM-08 does not overwrite a change made meanwhile (UC-40 3d)', async () => {
    prisma.tx.appointment.findUnique.mockResolvedValue(appointmentRow({ status: 'Cancelled' }));
    const res = await api('post', '/admin/appointments/300/cancel', {
      expectedStatus: 'Confirmed',
    });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('APPOINTMENT_CHANGED');
    expect(prisma.tx.appointment.updateMany).not.toHaveBeenCalled();
  });

  it('TC-ADM-08 a past appointment cannot be changed here', async () => {
    const past = appointmentRow();
    past.lastTimeSlot.startsAt = new Date(Date.now() - 3600000);
    prisma.tx.appointment.findUnique.mockResolvedValue(past);
    const res = await api('post', '/admin/appointments/300/cancel', {
      expectedStatus: 'Confirmed',
    });
    expect(res.body.error.code).toBe('NOT_A_FUTURE_APPOINTMENT');
  });

  it('TC-ADM-08 reassign: same reference and time, status Rescheduled, allocation moved, three emails', async () => {
    prisma.tx.appointment.findUnique.mockResolvedValue(appointmentRow());
    prisma.tx.timeSlot.findMany.mockResolvedValue([
      {
        id: 950,
        session: {
          clinic: { id: 1, name: 'Colombo' },
          doctor: { id: 9, user: { id: 41, fullName: 'Sunil Dias', email: '41@example.com' } },
        },
      },
    ]);

    const res = await api('post', '/admin/appointments/300/reassign', {
      doctorId: 9,
      expectedStatus: 'Confirmed',
    });
    await afterAnswer();

    expect(res.status).toBe(200);
    expect(prisma.tx.appointment.updateMany).toHaveBeenCalledWith({
      where: { id: 300, status: 'Confirmed' },
      data: { status: 'Rescheduled', timeSlotId: 950 },
    });
    expect(prisma.tx.slotAllocation.create).toHaveBeenCalledWith({
      data: { appointmentId: 300, timeSlotId: 950 },
    });
    // Only an active doctor of the same specialisation who is free then.
    const { where } = prisma.tx.timeSlot.findMany.mock.calls[0][0];
    expect(where.session.doctor).toMatchObject({ id: 9, isActive: true, specialisationId: 1 });
    expect(where.activeAllocation).toBeNull();
    expect(auditActions()).toEqual(['APPOINTMENT_REASSIGNED']);
    // Patient, old doctor and new doctor: three email copies queued (CC-53).
    expect(notificationRows().filter((r) => r.channel === 'EMAIL')).toHaveLength(3);
  });

  it('TC-ADM-08 reassign: 409 when the doctor is no longer free, or the slot was just taken', async () => {
    prisma.tx.appointment.findUnique.mockResolvedValue(appointmentRow());
    prisma.tx.timeSlot.findMany.mockResolvedValue([]);
    const body = { doctorId: 9, expectedStatus: 'Confirmed' };

    expect((await api('post', '/admin/appointments/300/reassign', body)).body.error.code).toBe(
      'NO_FREE_SLOT',
    );

    prisma.tx.timeSlot.findMany.mockResolvedValue([
      { id: 950, session: { clinic: { id: 1, name: 'C' }, doctor: { id: 9, user: {} } } },
    ]);
    prisma.tx.slotAllocation.create.mockRejectedValue(
      Object.assign(new Error('dup'), { code: 'P2002' }),
    );
    const res = await api('post', '/admin/appointments/300/reassign', body);
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('NO_FREE_SLOT');
  });
});

describe('specialisations and consultation types (FR-ADM-09, UC-43)', () => {
  it('TC-ADM-09 adds, renames and deactivates, with audit rows', async () => {
    prisma.tx.specialisation.create.mockResolvedValue({ id: 6, name: 'Neurology' });
    prisma.consultationType.findUnique.mockResolvedValue({ id: 2, isActive: true });
    prisma.tx.consultationType.update.mockResolvedValue({ id: 2, isActive: false });

    expect((await api('post', '/admin/specialisations', { name: 'Neurology' })).status).toBe(201);
    expect((await api('patch', '/admin/consultation-types/2', { isActive: false })).status).toBe(
      200,
    );
    expect(auditActions()).toEqual(['LOOKUP_ADDED', 'LOOKUP_DEACTIVATED']);
  });

  it('TC-ADM-09 refuses an empty or duplicate name', async () => {
    expect((await api('post', '/admin/specialisations', { name: '' })).status).toBe(400);
    prisma.tx.specialisation.create.mockRejectedValue(
      Object.assign(new Error('dup'), { code: 'P2002' }),
    );
    const res = await api('post', '/admin/specialisations', { name: 'Cardiology' });
    expect(res.status).toBe(409);
    expect(res.body.error.fields).toHaveProperty('name');
  });
});
