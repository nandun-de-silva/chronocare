'use strict';

// CC-106: a doctor opens an appointment (FR-DOC-03) and writes or reads the private
// consultation note (FR-DOC-05), and every other role is refused (FR-RBAC-07,
// SEC-DATA-03, security design 5.3). The database is mocked: the real-MySQL checks are
// in tests/integration/doctor-notes.int.test.js.

const request = require('supertest');
const jwt = require('jsonwebtoken');

jest.mock('../src/lib/prisma', () => ({
  userSession: { findUnique: jest.fn(), update: jest.fn() },
  auditLog: { create: jest.fn() },
  $transaction: jest.fn(),
}));

const app = require('../src/app');
const prisma = require('../src/lib/prisma');

const USER_ID = 30;
const DOCTOR_ID = 5;
const APPOINTMENT_ID = 25;

const tx = {
  appointment: { findFirst: jest.fn(), findMany: jest.fn() },
  consultationNote: { create: jest.fn() },
  auditLog: { create: jest.fn() },
};

const cookie = `cc_session=${jwt.sign(
  { sid: 'doctor-notes-session', sub: String(USER_ID) },
  process.env.JWT_SECRET,
  { algorithm: 'HS256', issuer: 'chronocare-api', audience: 'chronocare-web', expiresIn: 3600 },
)}`;

function loggedInAs(role) {
  prisma.userSession.findUnique.mockResolvedValue({
    id: 99,
    userId: USER_ID,
    lastActivityAt: new Date(),
    expiresAt: new Date(Date.now() + 3600000),
    revokedAt: null,
    user: {
      id: USER_ID,
      fullName: 'Test User',
      email: 'user@example.test',
      isActive: true,
      emailVerifiedAt: new Date(),
      role: { code: role },
      patient: role === 'PATIENT' ? { id: 7 } : null,
      doctor: role === 'DOCTOR' ? { id: DOCTOR_ID } : null,
      receptionistClinics: role === 'RECEPTIONIST' ? [{ clinicId: 1, isActive: true }] : [],
    },
  });
}

const PAST = new Date('2026-11-20T03:30:00.000Z');

function appointmentRow(overrides = {}) {
  return {
    id: APPOINTMENT_ID,
    reference: 'CC-APT-25',
    status: 'Completed',
    serviceNameSnapshot: 'General Consultation',
    reason: 'Chest pain for two days',
    consultationType: { id: 1, name: 'In-person' },
    patient: { id: 7, mobileNumber: '0771234567', user: { fullName: 'Nimal Silva' } },
    lastTimeSlot: {
      startsAt: PAST,
      endsAt: new Date(PAST.getTime() + 15 * 60000),
      session: {
        doctorId: DOCTOR_ID,
        clinic: { id: 1, name: 'Colombo Central', address: '1 Main St', city: 'Colombo' },
      },
    },
    consultationNote: null,
    ...overrides,
  };
}

const NOTE = {
  id: 40,
  notes: 'Rest and fluids.',
  diagnosis: 'Viral fever',
  treatment: null,
  createdAt: new Date('2026-11-20T04:00:00.000Z'),
  updatedAt: new Date('2026-11-20T04:00:00.000Z'),
};

const detailUrl = `/api/doctors/me/appointments/${APPOINTMENT_ID}`;
// PR #90's mark-Completed route. The #90 review may move it to api.md's
// POST /api/appointments/:appointmentId/complete: re-check after #90 merges, together with
// client/src/pages/doctor/doctor-api.js.
const COMPLETE_URL = `/api/doctors/me/appointments/${APPOINTMENT_ID}/complete`;
const noteUrl = `/api/appointments/${APPOINTMENT_ID}/consultation-notes`;
const send = (method, url, body) => {
  const r = request(app)[method](url).set('Cookie', cookie).set('X-ChronoCare-Request', '1');
  return body === undefined ? r : r.send(body);
};

beforeEach(() => {
  jest.resetAllMocks();
  prisma.userSession.update.mockResolvedValue({});
  prisma.auditLog.create.mockResolvedValue({});
  prisma.$transaction.mockImplementation((fn) => fn(tx));
  tx.appointment.findMany.mockResolvedValue([]);
  tx.auditLog.create.mockResolvedValue({});
  loggedInAs('DOCTOR');
});

describe('GET /api/doctors/me/appointments/:appointmentId', () => {
  it('TC-DOC-03 shows only the permitted patient details and earlier visits with this doctor', async () => {
    tx.appointment.findFirst.mockResolvedValue(appointmentRow());
    tx.appointment.findMany.mockResolvedValue([
      {
        id: 20,
        reference: 'CC-APT-20',
        status: 'Completed',
        lastTimeSlot: {
          startsAt: new Date('2026-10-01T03:30:00.000Z'),
          session: { clinic: { name: 'Colombo Central' } },
        },
      },
    ]);

    const res = await send('get', detailUrl);

    expect(res.status).toBe(200);
    expect(res.body.data.patient).toEqual({
      id: 7,
      name: 'Nimal Silva',
      mobileNumber: '0771234567',
    });
    expect(res.body.data.reason).toBe('Chest pain for two days');
    expect(res.body.data.previousAppointments).toEqual([
      expect.objectContaining({ id: 20, status: 'Completed', clinicName: 'Colombo Central' }),
    ]);
    expect(res.body.data).toMatchObject({ canComplete: false, canAddNote: true, hasNote: false });

    // Nothing else about the patient is asked for (FR-DOC-03: "No other patient information").
    const { select } = tx.appointment.findFirst.mock.calls[0][0];
    expect(select.patient.select).toEqual({
      id: true,
      mobileNumber: true,
      user: { select: { fullName: true } },
    });
    expect(select.consultationNote).toEqual({ select: { id: true } }); // never the note text

    // The earlier visits are limited to this patient with this doctor.
    const previousWhere = tx.appointment.findMany.mock.calls[0][0].where;
    expect(previousWhere.patientId).toBe(7);
    expect(previousWhere.lastTimeSlot.is.session.is.doctorId).toBe(DOCTOR_ID);
  });

  it('TC-RBAC-07 uses the doctor from the session and only Confirmed, Rescheduled or Completed appointments', async () => {
    tx.appointment.findFirst.mockResolvedValue(appointmentRow());

    await send('get', `${detailUrl}?doctorId=999`);

    const { where } = tx.appointment.findFirst.mock.calls[0][0];
    expect(where.lastTimeSlot.is.session.is.doctorId).toBe(DOCTOR_ID);
    expect(where.status).toEqual({ in: ['Confirmed', 'Rescheduled', 'Completed'] });
  });

  it('TC-RBAC-07 answers 404 for another doctor’s, a Pending or a Cancelled appointment, and records nothing', async () => {
    tx.appointment.findFirst.mockResolvedValue(null);

    const res = await send('get', detailUrl);

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('APPOINTMENT_NOT_FOUND');
    expect(tx.auditLog.create).not.toHaveBeenCalled();
  });

  it('TC-DOC-03 audits the view as PATIENT_RECORD_VIEWED in the same transaction (SEC-LOG-02)', async () => {
    tx.appointment.findFirst.mockResolvedValue(appointmentRow());

    await send('get', detailUrl);

    expect(tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        userId: USER_ID,
        action: 'PATIENT_RECORD_VIEWED',
        recordType: 'Patient',
        recordId: '7',
      }),
    });
    expect(JSON.stringify(tx.auditLog.create.mock.calls)).not.toContain('Chest pain');
  });

  it('TC-DOC-04 offers Complete only for an active appointment that has started', async () => {
    tx.appointment.findFirst.mockResolvedValue(appointmentRow({ status: 'Confirmed' }));
    const started = await send('get', detailUrl);
    expect(started.body.data).toMatchObject({ canComplete: true, canAddNote: false });

    tx.appointment.findFirst.mockResolvedValue(
      appointmentRow({
        status: 'Confirmed',
        lastTimeSlot: {
          ...appointmentRow().lastTimeSlot,
          startsAt: new Date(Date.now() + 3600000),
        },
      }),
    );
    const future = await send('get', detailUrl);
    expect(future.body.data.canComplete).toBe(false);
  });

  it('answers 400 for an appointment ID that is not a positive whole number', async () => {
    const res = await send('get', '/api/doctors/me/appointments/abc');
    expect(res.status).toBe(400);
  });
});

describe('consultation notes', () => {
  it('TC-DOC-05 saves a note for the doctor’s own Completed appointment and audits it without the text', async () => {
    tx.appointment.findFirst.mockResolvedValue({
      id: APPOINTMENT_ID,
      status: 'Completed',
      consultationNote: null,
    });
    tx.consultationNote.create.mockResolvedValue(NOTE);

    const res = await send('post', noteUrl, {
      notes: '  Rest and fluids.  ',
      diagnosis: 'Viral fever',
    });

    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ id: 40, notes: 'Rest and fluids.' });
    expect(tx.consultationNote.create.mock.calls[0][0].data).toEqual({
      appointmentId: APPOINTMENT_ID,
      doctorId: DOCTOR_ID,
      notes: 'Rest and fluids.',
      diagnosis: 'Viral fever',
      treatment: null,
    });
    expect(tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        action: 'PATIENT_RECORD_CHANGED',
        recordType: 'ConsultationNote',
        recordId: '40',
      }),
    });
    expect(JSON.stringify(tx.auditLog.create.mock.calls)).not.toMatch(
      /Rest and fluids|Viral fever/,
    );
  });

  it('TC-DOC-05 refuses a note for an appointment that is not Completed (409)', async () => {
    tx.appointment.findFirst.mockResolvedValue({
      id: APPOINTMENT_ID,
      status: 'Confirmed',
      consultationNote: null,
    });

    const res = await send('post', noteUrl, { notes: 'Too early.' });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('APPOINTMENT_NOT_COMPLETED');
    expect(tx.consultationNote.create).not.toHaveBeenCalled();
  });

  it('TC-DOC-05 refuses a second note for the same appointment (409), also when two saves race', async () => {
    tx.appointment.findFirst.mockResolvedValue({
      id: APPOINTMENT_ID,
      status: 'Completed',
      consultationNote: NOTE,
    });
    const existing = await send('post', noteUrl, { notes: 'Again.' });
    expect(existing.status).toBe(409);
    expect(existing.body.error.code).toBe('NOTE_ALREADY_EXISTS');

    tx.appointment.findFirst.mockResolvedValue({
      id: APPOINTMENT_ID,
      status: 'Completed',
      consultationNote: null,
    });
    tx.consultationNote.create.mockRejectedValue(
      Object.assign(new Error('unique'), { code: 'P2002' }),
    );
    const raced = await send('post', noteUrl, { notes: 'Again.' });
    expect(raced.status).toBe(409);
  });

  it.each([
    ['no notes', {}],
    ['empty notes', { notes: '   ' }],
    ['notes too long', { notes: 'x'.repeat(5001) }],
    ['a doctor ID from the client', { notes: 'Fine.', doctorId: 999 }],
  ])('TC-DOC-05 answers 400 for %s and saves nothing', async (_case, body) => {
    const res = await send('post', noteUrl, body);
    expect(res.status).toBe(400);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('TC-SEC-DATA-03 lets the treating doctor read the note and audits it as NOTE_VIEWED:TREATING', async () => {
    tx.appointment.findFirst.mockResolvedValue({
      id: APPOINTMENT_ID,
      status: 'Completed',
      consultationNote: NOTE,
    });

    const res = await send('get', noteUrl);

    expect(res.status).toBe(200);
    expect(res.body.data.notes).toBe('Rest and fluids.');
    expect(tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        userId: USER_ID,
        action: 'NOTE_VIEWED:TREATING',
        recordType: 'ConsultationNote',
        recordId: '40',
      }),
    });
    const { where } = tx.appointment.findFirst.mock.calls[0][0];
    expect(where.lastTimeSlot.is.session.is.doctorId).toBe(DOCTOR_ID);
  });

  it('TC-SEC-DATA-03 returns no note (and audits nothing) when none has been written', async () => {
    tx.appointment.findFirst.mockResolvedValue({
      id: APPOINTMENT_ID,
      status: 'Completed',
      consultationNote: null,
    });

    const res = await send('get', noteUrl);

    expect(res.status).toBe(200);
    expect(res.body.data).toBeNull();
    expect(tx.auditLog.create).not.toHaveBeenCalled();
  });

  it('TC-SEC-DATA-03 answers 404 for another doctor’s appointment', async () => {
    tx.appointment.findFirst.mockResolvedValue(null);

    const read = await send('get', noteUrl);
    const write = await send('post', noteUrl, { notes: 'Not mine.' });

    expect(read.status).toBe(404);
    expect(write.status).toBe(404);
    expect(tx.consultationNote.create).not.toHaveBeenCalled();
  });
});

describe('every other role is refused (security design 5.3)', () => {
  const routes = [
    ['get', detailUrl],
    ['post', COMPLETE_URL],
    ['get', '/api/doctors/me/dashboard'],
    ['get', noteUrl],
    ['post', noteUrl],
  ];

  it.each(['PATIENT', 'RECEPTIONIST', 'ADMIN'].flatMap((role) => routes.map((r) => [role, ...r])))(
    'TC-RBAC-07 TC-SEC-DATA-03 %s: %s %s answers 403 and records ACCESS_DENIED',
    async (role, method, url) => {
      loggedInAs(role);

      const res = await send(method, url, method === 'post' ? { notes: 'x' } : undefined);

      expect(res.status).toBe(403);
      expect(prisma.$transaction).not.toHaveBeenCalled();
      expect(prisma.auditLog.create).toHaveBeenCalledWith({
        data: expect.objectContaining({ action: 'ACCESS_DENIED', userId: USER_ID }),
      });
    },
  );

  it.each(routes)('a visitor without a login gets 401 for %s %s', async (method, url) => {
    const res = await request(app)[method](url).set('X-ChronoCare-Request', '1');
    expect(res.status).toBe(401);
  });
});
