// Patient support requests (CC-44, UC-23). The database is a fake, so these tests check
// the rules, who can see what, and what is written.
const request = require('supertest');

jest.mock('../src/lib/prisma', () => ({
  userSession: { findUnique: jest.fn() },
  auditLog: { create: jest.fn() },
  supportRequest: {
    create: jest.fn(),
    update: jest.fn(),
    findMany: jest.fn(),
    findFirst: jest.fn(),
  },
  appointment: { findFirst: jest.fn(), findMany: jest.fn() },
  clinic: { findFirst: jest.fn() },
  receptionistClinic: { findMany: jest.fn() },
  user: { findMany: jest.fn() },
  notification: { createMany: jest.fn() },
  $transaction: jest.fn(),
}));

jest.mock('../src/lib/session', () => ({
  ...jest.requireActual('../src/lib/session'),
  loadSession: jest.fn(),
}));

const app = require('../src/app');
const prisma = require('../src/lib/prisma');
const { loadSession } = require('../src/lib/session');
const { buildReference } = require('../src/services/support.service');

const PATIENT = { userId: 7, role: 'PATIENT', patientId: 3, doctorId: null, clinicIds: [] };
const VALID = { type: 'INQUIRY', subject: 'Parking', description: 'Is there parking?' };

const post = (body) =>
  request(app)
    .post('/api/support/requests')
    .set('X-ChronoCare-Request', '1')
    .set('Cookie', 'chronocare_session=test')
    .send(body);
const get = (path) => request(app).get(path).set('Cookie', 'chronocare_session=test');

function savedRow(overrides = {}) {
  return {
    id: 42,
    reference: 'SR-2026-00042',
    userId: 7,
    type: 'INQUIRY',
    clinicId: null,
    appointmentId: null,
    subject: 'Parking',
    description: 'Is there parking?',
    status: 'OPEN',
    createdAt: new Date('2026-11-24T04:00:00.000Z'),
    ...overrides,
  };
}

beforeEach(() => {
  jest.resetAllMocks();
  loadSession.mockResolvedValue({ user: PATIENT, sessionId: 1 });
  prisma.$transaction.mockImplementation((fn) => fn(prisma));
  prisma.supportRequest.create.mockResolvedValue({ id: 42 });
  prisma.supportRequest.update.mockImplementation(async ({ data }) =>
    savedRow({ reference: data.reference }),
  );
  prisma.auditLog.create.mockResolvedValue({});
  prisma.user.findMany.mockResolvedValue([{ id: 1 }]);
  prisma.receptionistClinic.findMany.mockResolvedValue([{ userId: 9 }]);
  prisma.notification.createMany.mockResolvedValue({ count: 1 });
});

describe('reference', () => {
  it('uses SR-year-five digits in Sri Lanka time', () => {
    expect(buildReference(42, new Date('2026-12-31T19:00:00.000Z'))).toBe('SR-2027-00042');
  });
});

describe('POST /api/support/requests', () => {
  it.each(['INQUIRY', 'COMPLAINT', 'FEEDBACK', 'APPOINTMENT_REQUEST'])(
    'accepts type %s with status Open',
    async (type) => {
      prisma.supportRequest.update.mockImplementation(async ({ data }) =>
        savedRow({ type, reference: data.reference }),
      );
      const res = await post({ ...VALID, type });
      expect(res.status).toBe(201);
      expect(res.body.data.status).toBe('OPEN');
      expect(res.body.data.reference).toMatch(/^SR-\d{4}-00042$/);
    },
  );

  it.each([
    ['unknown type', { ...VALID, type: 'OTHER' }, 'type'],
    ['blank subject', { ...VALID, subject: '   ' }, 'subject'],
    ['subject over 200', { ...VALID, subject: 'a'.repeat(201) }, 'subject'],
    ['blank description', { ...VALID, description: '' }, 'description'],
    ['description over 2000', { ...VALID, description: 'a'.repeat(2001) }, 'description'],
  ])('refuses %s', async (_name, body, field) => {
    const res = await post(body);
    expect(res.status).toBe(400);
    expect(res.body.error.fields[field]).toBeDefined();
    expect(prisma.supportRequest.create).not.toHaveBeenCalled();
  });

  it('refuses a client-set status', async () => {
    const res = await post({ ...VALID, status: 'CLOSED' });
    expect(res.status).toBe(400);
  });

  it("refuses another patient's appointment with 404 and saves nothing", async () => {
    prisma.appointment.findFirst.mockResolvedValue(null);
    const res = await post({ ...VALID, appointmentId: 99 });
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('APPOINTMENT_NOT_FOUND');
    expect(prisma.appointment.findFirst.mock.calls[0][0].where).toEqual({ id: 99, patientId: 3 });
    expect(prisma.supportRequest.create).not.toHaveBeenCalled();
  });

  it("uses the appointment's clinic and notifies its receptionists", async () => {
    prisma.appointment.findFirst.mockResolvedValue({
      lastTimeSlot: { session: { clinicId: 5 } },
    });
    prisma.supportRequest.update.mockImplementation(async ({ data }) =>
      savedRow({ clinicId: 5, appointmentId: 8, reference: data.reference }),
    );
    const res = await post({ ...VALID, appointmentId: 8, clinicId: 2 });
    expect(res.status).toBe(201);
    expect(prisma.supportRequest.create.mock.calls[0][0].data.clinicId).toBe(5);
    expect(prisma.receptionistClinic.findMany.mock.calls[0][0].where.clinicId).toBe(5);
    expect(prisma.notification.createMany.mock.calls[0][0].data[0].userId).toBe(9);
  });

  it('notifies the administrators when there is no clinic', async () => {
    await post(VALID);
    expect(prisma.user.findMany.mock.calls[0][0].where.role).toEqual({ code: 'ADMIN' });
    const note = prisma.notification.createMany.mock.calls[0][0].data[0];
    expect(note.userId).toBe(1);
    expect(note.message).not.toContain('parking');
  });

  it('refuses an inactive or unknown clinic', async () => {
    prisma.clinic.findFirst.mockResolvedValue(null);
    const res = await post({ ...VALID, clinicId: 77 });
    expect(res.status).toBe(400);
    expect(res.body.error.fields.clinicId).toBeDefined();
  });

  it('writes the audit row in the transaction', async () => {
    await post(VALID);
    expect(prisma.auditLog.create.mock.calls[0][0].data).toMatchObject({
      userId: 7,
      action: 'SUPPORT_REQUEST_CREATED',
      recordType: 'SupportRequest',
      recordId: '42',
    });
  });

  it('keeps the request when the notification fails (FR-NOT-10)', async () => {
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
    prisma.notification.createMany.mockRejectedValue(new Error('down'));
    const res = await post(VALID);
    expect(res.status).toBe(201);
    expect(spy).toHaveBeenCalledWith(expect.stringContaining('SUPPORT_NOTIFICATION_FAILED'));
    spy.mockRestore();
  });

  it('refuses a doctor', async () => {
    loadSession.mockResolvedValue({
      user: { ...PATIENT, role: 'DOCTOR', patientId: null, doctorId: 2 },
      sessionId: 1,
    });
    const res = await post(VALID);
    expect(res.status).toBe(403);
  });
});

describe('reading requests', () => {
  it('lists only the logged-in patient requests', async () => {
    prisma.supportRequest.findMany.mockResolvedValue([savedRow()]);
    const res = await get('/api/support/requests');
    expect(res.status).toBe(200);
    expect(res.body.data[0].reference).toBe('SR-2026-00042');
    expect(prisma.supportRequest.findMany.mock.calls[0][0].where).toEqual({ userId: 7 });
  });

  it("answers 404 for another patient's request", async () => {
    prisma.supportRequest.findFirst.mockResolvedValue(null);
    const res = await get('/api/support/requests/50');
    expect(res.status).toBe(404);
    expect(prisma.supportRequest.findFirst.mock.calls[0][0].where).toEqual({ id: 50, userId: 7 });
  });

  it('answers 404 for a bad id', async () => {
    const res = await get('/api/support/requests/abc');
    expect(res.status).toBe(404);
    expect(prisma.supportRequest.findFirst).not.toHaveBeenCalled();
  });

  it('shows staff replies without staff IDs', async () => {
    prisma.supportRequest.findFirst.mockResolvedValue({
      ...savedRow(),
      clinic: null,
      appointment: null,
      replies: [{ id: 1, authorUserId: 9, message: 'Yes', createdAt: new Date() }],
    });
    const res = await get('/api/support/requests/42');
    expect(res.body.data.replies[0].author).toBe('Clinic staff');
    expect(res.body.data.replies[0].authorUserId).toBeUndefined();
  });

  it('limits appointment options to the patient', async () => {
    prisma.appointment.findMany.mockResolvedValue([]);
    const res = await get('/api/support/appointment-options');
    expect(res.status).toBe(200);
    expect(prisma.appointment.findMany.mock.calls[0][0].where).toEqual({ patientId: 3 });
  });
});
