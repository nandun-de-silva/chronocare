// Notifications (CC-53; CC-4 FR-NOT-01 to 13, api.md 10).
// The database and the mail server are fakes. The real-MySQL checks (reminder sent once,
// a rolled-back change leaves no rows) are in tests/integration/notifications.int.test.js.
const request = require('supertest');
const jwt = require('jsonwebtoken');

jest.mock('../src/lib/prisma', () => ({
  userSession: { findUnique: jest.fn(), update: jest.fn() },
  auditLog: { create: jest.fn() },
  notification: {
    findMany: jest.fn(),
    findFirst: jest.fn(),
    count: jest.fn(),
    update: jest.fn(),
    updateMany: jest.fn(),
  },
  appointment: { findMany: jest.fn() },
  $transaction: jest.fn(),
}));
jest.mock('../src/lib/mailer', () => ({ sendMail: jest.fn() }));

const app = require('../src/app');
const prisma = require('../src/lib/prisma');
const { sendMail } = require('../src/lib/mailer');
const notifications = require('../src/services/notification.service');

const USER_ID = 30;
const cookie = `cc_session=${jwt.sign({ sid: 'user-session', sub: String(USER_ID) }, process.env.JWT_SECRET, { algorithm: 'HS256', issuer: 'chronocare-api', audience: 'chronocare-web', expiresIn: 3600 })}`;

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
      patient: role === 'PATIENT' ? { id: 12 } : null,
      doctor: role === 'DOCTOR' ? { id: 4 } : null,
      receptionistClinics: [],
    },
  });
}

const api = (method, path) => {
  const r = request(app)[method](`/api${path}`).set('Cookie', cookie);
  if (method !== 'get') r.set('X-ChronoCare-Request', '1');
  return r;
};

beforeEach(() => {
  jest.clearAllMocks();
  loggedInAs('PATIENT');
  prisma.notification.findMany.mockResolvedValue([]);
  prisma.notification.count.mockResolvedValue(0);
  prisma.notification.updateMany.mockResolvedValue({ count: 1 });
  prisma.notification.update.mockResolvedValue({});
  sendMail.mockResolvedValue();
});

describe('the in-app list (FR-NOT-09)', () => {
  it('needs a login', async () => {
    const res = await request(app).get('/api/notifications');
    expect(res.status).toBe(401);
  });

  it.each(['PATIENT', 'DOCTOR', 'RECEPTIONIST', 'ADMIN'])(
    'a %s sees only their own in-app notifications, newest first',
    async (role) => {
      loggedInAs(role);
      prisma.notification.findMany.mockResolvedValue([
        {
          id: 5,
          type: 'BOOKING_CONFIRMED',
          title: 'Confirmed',
          message: 'm',
          appointmentId: 1,
          createdAt: new Date('2026-11-20T04:00:00Z'),
          readAt: null,
        },
      ]);
      prisma.notification.count.mockResolvedValueOnce(1).mockResolvedValueOnce(1);

      const res = await api('get', '/notifications?page=1');

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ total: 1, unread: 1, page: 1, pageSize: 20 });
      expect(res.body.items[0]).toMatchObject({ id: 5, read: false });
      const query = prisma.notification.findMany.mock.calls[0][0];
      // The user comes from the session; EMAIL rows are the outbox, not the list.
      expect(query.where).toEqual({ userId: USER_ID, channel: 'IN_APP' });
      expect(query.orderBy).toEqual([{ createdAt: 'desc' }, { id: 'desc' }]);
    },
  );

  it('a user ID in the query is refused, never used', async () => {
    const res = await api('get', '/notifications?userId=31');
    expect(res.status).toBe(400);
    expect(prisma.notification.findMany).not.toHaveBeenCalled();
  });

  it('gives the unread count', async () => {
    prisma.notification.count.mockResolvedValue(3);
    const res = await api('get', '/notifications/unread-count');
    expect(res.body).toEqual({ unread: 3 });
    expect(prisma.notification.count.mock.calls[0][0].where).toEqual({
      userId: USER_ID,
      channel: 'IN_APP',
      readAt: null,
    });
  });
});

describe('mark as read', () => {
  it('marks the user’s own notification as read', async () => {
    prisma.notification.findFirst.mockResolvedValue({ id: 5 });
    const res = await api('patch', '/notifications/5/read');
    expect(res.status).toBe(200);
    expect(prisma.notification.findFirst.mock.calls[0][0].where).toEqual({
      id: 5,
      userId: USER_ID,
      channel: 'IN_APP',
    });
    expect(prisma.notification.updateMany.mock.calls[0][0]).toMatchObject({
      where: { id: 5, userId: USER_ID, readAt: null },
      data: { status: 'READ' },
    });
  });

  it('another user’s notification answers 404 and changes nothing', async () => {
    prisma.notification.findFirst.mockResolvedValue(null);
    const res = await api('patch', '/notifications/6/read');
    expect(res.status).toBe(404);
    expect(prisma.notification.updateMany).not.toHaveBeenCalled();
  });

  it('a malformed ID answers 404', async () => {
    const res = await api('patch', '/notifications/abc/read');
    expect(res.status).toBe(404);
  });

  it('mark all as read touches only this user’s unread in-app rows', async () => {
    prisma.notification.updateMany.mockResolvedValue({ count: 4 });
    const res = await api('post', '/notifications/read-all');
    expect(res.body).toEqual({ updated: 4 });
    expect(prisma.notification.updateMany.mock.calls[0][0].where).toEqual({
      userId: USER_ID,
      channel: 'IN_APP',
      readAt: null,
    });
  });

  it('needs the CSRF header', async () => {
    const res = await request(app).post('/api/notifications/read-all').set('Cookie', cookie);
    expect(res.status).toBe(403);
  });
});

describe('notify() inside a transaction', () => {
  const tx = () => ({ notification: { create: jest.fn(async () => ({ id: 1 })) } });
  const base = { type: 'SYSTEM', title: 't', message: 'm', appointmentId: 3 };

  it('always writes an in-app row, plus a PENDING email row by default', async () => {
    const t = tx();
    await notifications.notify(t, { ...base, user: { id: 1, emailCopyEnabled: true } });
    const rows = t.notification.create.mock.calls.map((c) => c[0].data);
    expect(rows).toEqual([
      expect.objectContaining({ userId: 1, channel: 'IN_APP', status: 'SENT' }),
      expect.objectContaining({ userId: 1, channel: 'EMAIL', status: 'PENDING' }),
    ]);
  });

  it.each([
    ['email copies are off (FR-NOT-13)', { id: 1, emailCopyEnabled: false }, {}],
    ['the account is inactive', { id: 1, isActive: false }, {}],
    ['the caller asks for in-app only', { id: 1 }, { email: false }],
  ])('no email row when %s', async (_why, user, extra) => {
    const t = tx();
    await notifications.notify(t, { ...base, ...extra, user });
    expect(t.notification.create.mock.calls.map((c) => c[0].data.channel)).toEqual(['IN_APP']);
  });
});

describe('sending queued emails (FR-NOT-10)', () => {
  const row = (id, extra = {}) => ({
    id,
    title: 'Your ChronoCare appointment is confirmed',
    message: 'Your appointment CC-APT-1 is confirmed.',
    sentAt: null,
    user: { email: `${id}@example.com`, fullName: 'Kamala', isActive: true },
    ...extra,
  });

  it('sends each PENDING row once and marks it SENT', async () => {
    prisma.notification.findMany.mockResolvedValueOnce([row(1), row(2)]);
    const result = await notifications.sendQueuedEmails();
    expect(result).toEqual({ sent: 2, failed: 0 });
    expect(sendMail).toHaveBeenCalledTimes(2);
    expect(prisma.notification.update.mock.calls.map((c) => c[0].data.status)).toEqual([
      'SENT',
      'SENT',
    ]);
  });

  it('a failed email is recorded as FAILED and the job carries on', async () => {
    prisma.notification.findMany.mockResolvedValueOnce([row(1), row(2)]);
    sendMail.mockRejectedValueOnce(Object.assign(new Error('down'), { code: 'ECONNREFUSED' }));
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});

    const result = await notifications.sendQueuedEmails();

    expect(result).toEqual({ sent: 1, failed: 1 });
    expect(prisma.notification.update.mock.calls[0][0]).toEqual({
      where: { id: 1 },
      data: { status: 'FAILED', sentAt: null },
    });
    // The log has the row ID and the error code, never the address.
    expect(spy.mock.calls[0][0]).toBe('EMAIL_SEND_FAILED notification 1 (ECONNREFUSED)');
    spy.mockRestore();
  });

  it('a row another run already claimed is skipped (no double email)', async () => {
    prisma.notification.findMany.mockResolvedValueOnce([row(1)]);
    prisma.notification.updateMany.mockResolvedValueOnce({ count: 0 });
    const result = await notifications.sendQueuedEmails();
    expect(result).toEqual({ sent: 0, failed: 0 });
    expect(sendMail).not.toHaveBeenCalled();
  });

  it('the claim only matches the sentAt value that was read', async () => {
    prisma.notification.findMany.mockResolvedValueOnce([row(1)]);
    await notifications.sendQueuedEmails();
    expect(prisma.notification.updateMany.mock.calls[0][0].where).toEqual({
      id: 1,
      status: 'PENDING',
      sentAt: null,
    });
  });

  it('the email has the message and no medical details (FR-NOT-12)', async () => {
    prisma.notification.findMany.mockResolvedValueOnce([row(1)]);
    await notifications.sendQueuedEmails();
    const mail = sendMail.mock.calls[0][0];
    expect(mail).toMatchObject({ to: '1@example.com', subject: row(1).title });
    expect(mail.text).toContain('Your appointment CC-APT-1 is confirmed.');
  });

  it('an inactive account gets no email; the row is FAILED', async () => {
    prisma.notification.findMany.mockResolvedValueOnce([
      row(1, { user: { email: 'x@example.com', fullName: 'X', isActive: false } }),
    ]);
    jest.spyOn(console, 'error').mockImplementation(() => {});
    const result = await notifications.sendQueuedEmails();
    expect(result.failed).toBe(1);
    expect(sendMail).not.toHaveBeenCalled();
  });
});

describe('the 24-hour reminder (FR-NOT-05)', () => {
  const now = new Date('2026-11-20T04:00:00.000Z');

  it('looks only for Confirmed or Rescheduled appointments in the next 24 hours, reminders on', async () => {
    prisma.appointment.findMany.mockResolvedValue([]);
    await notifications.queueReminders(now);
    const { where } = prisma.appointment.findMany.mock.calls[0][0];
    expect(where.status).toEqual({ in: ['Confirmed', 'Rescheduled'] });
    expect(where.lastTimeSlot.is.startsAt).toEqual({
      gt: now,
      lte: new Date('2026-11-21T04:00:00.000Z'),
    });
    expect(where.patient.is.user.is).toEqual({ remindersEnabled: true, isActive: true });
  });

  function reminderTx(appointment, existingReminders) {
    return {
      $queryRaw: jest.fn(async () => []),
      appointment: { findUnique: jest.fn(async () => appointment) },
      notification: {
        count: jest.fn(async () => existingReminders),
        create: jest.fn(async () => ({ id: 1 })),
      },
    };
  }
  const due = {
    id: 7,
    reference: 'CC-APT-7',
    status: 'Confirmed',
    reason: 'Chest pain', // never used in a message
    patient: { user: { id: 60, isActive: true, emailCopyEnabled: true } },
    lastTimeSlot: {
      startsAt: new Date('2026-11-21T03:00:00.000Z'),
      session: { clinic: { name: 'Colombo' }, doctor: { user: { fullName: 'Nimal Perera' } } },
    },
  };

  it('adds an in-app reminder and an email copy, with no medical details', async () => {
    const t = reminderTx(due, 0);
    prisma.appointment.findMany.mockResolvedValue([{ id: 7 }]);
    prisma.$transaction.mockImplementation((work) => work(t));
    const deliver = jest.spyOn(notifications, 'deliverSoon').mockImplementation(() => {});

    expect(await notifications.queueReminders(now)).toBe(1);

    const rows = t.notification.create.mock.calls.map((c) => c[0].data);
    expect(rows.map((r) => r.channel)).toEqual(['IN_APP', 'EMAIL']);
    expect(rows[0]).toMatchObject({ type: 'APPOINTMENT_REMINDER', userId: 60, appointmentId: 7 });
    expect(rows[0].message).toContain('CC-APT-7 with Dr Nimal Perera at Colombo');
    expect(rows[0].message).not.toContain('Chest pain');
    // The appointment row is locked first, so two runs cannot both add a reminder.
    expect(t.$queryRaw.mock.calls[0][0].join('?')).toMatch(/FOR UPDATE/);
    deliver.mockRestore();
  });

  it('is sent once: no new reminder when one exists for this start time', async () => {
    const t = reminderTx(due, 1);
    prisma.appointment.findMany.mockResolvedValue([{ id: 7 }]);
    prisma.$transaction.mockImplementation((work) => work(t));
    expect(await notifications.queueReminders(now)).toBe(0);
    expect(t.notification.create).not.toHaveBeenCalled();
    expect(t.notification.count.mock.calls[0][0].where).toMatchObject({
      appointmentId: 7,
      type: 'APPOINTMENT_REMINDER',
      createdAt: { gte: new Date('2026-11-20T02:00:00.000Z') },
    });
  });

  it('no reminder if the appointment was cancelled meanwhile', async () => {
    const t = reminderTx({ ...due, status: 'Cancelled' }, 0);
    prisma.appointment.findMany.mockResolvedValue([{ id: 7 }]);
    prisma.$transaction.mockImplementation((work) => work(t));
    expect(await notifications.queueReminders(now)).toBe(0);
    expect(t.notification.create).not.toHaveBeenCalled();
  });
});
