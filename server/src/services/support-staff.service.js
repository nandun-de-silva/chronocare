// Answering support requests (CC-52; UC-24, UC-25; CC-4 FR-SUP-06 to 08, 10, 13, 15,
// FR-NOT-06, FR-REC-12; api.md 9).
//
// Who sees what (FR-SUP-06):
// - A receptionist sees the requests of their assigned clinics (req.user.clinicIds).
//   A request at another clinic, or with no clinic, answers 404.
// - An administrator sees every request.
// - A patient only ever sees their own (CC-44 support.service.js), and here may reply
//   and reopen.
//
// Status rules (api.md 9.2, checked on the server):
//   OPEN        -> IN_PROGRESS, RESOLVED, CLOSED
//   IN_PROGRESS -> RESOLVED, CLOSED
//   RESOLVED    -> IN_PROGRESS, CLOSED      (and the patient may reopen it for 7 days)
//   CLOSED      -> nothing: the conversation has ended
// A staff reply to an OPEN request moves it to IN_PROGRESS, because someone is now on it.
// A RESOLVED request closes by itself 7 days after it was resolved (FR-SUP-10, A7).
//
// Every reply and status change writes its audit row in the same transaction (FR-SUP-15),
// and the patient's notification rows too; the emails go out after the commit (FR-NOT-06,
// FR-NOT-10). Notifications never quote the message: it may contain medical details.
const { httpError } = require('../lib/http-error');
const prisma = require('../lib/prisma');
const notifications = require('./notification.service');

const STAFF = ['RECEPTIONIST', 'ADMIN'];
const REOPEN_DAYS = 7;
const DAY_MS = 24 * 60 * 60 * 1000;
const PAGE_SIZE = 20;

const TRANSITIONS = {
  OPEN: ['IN_PROGRESS', 'RESOLVED', 'CLOSED'],
  IN_PROGRESS: ['RESOLVED', 'CLOSED'],
  RESOLVED: ['IN_PROGRESS', 'CLOSED'],
  CLOSED: [],
};
const STATUS_WORDS = {
  OPEN: 'Open',
  IN_PROGRESS: 'In Progress',
  RESOLVED: 'Resolved',
  CLOSED: 'Closed',
};

const notFound = () => httpError(404, 'NOT_FOUND', 'Support request not found.');

// The requests this person may open. null = none.
function scopeOf(actor) {
  if (actor?.role === 'ADMIN') return {};
  if (actor?.role === 'RECEPTIONIST') return { clinicId: { in: actor.clinicIds || [] } };
  if (actor?.role === 'PATIENT') return { userId: actor.userId };
  return null;
}

function auditRow(tx, action, actor, ip, requestId) {
  return tx.auditLog.create({
    data: {
      userId: actor?.userId ?? null,
      action,
      recordType: 'SupportRequest',
      recordId: String(requestId),
      ipAddress: ip || null,
    },
  });
}

// Locks the request row, then reads it within the person's scope.
async function loadForChange(tx, actor, requestId) {
  const scope = scopeOf(actor);
  if (!scope) throw notFound();
  await tx.$queryRaw`SELECT id FROM SupportRequest WHERE id = ${requestId} FOR UPDATE`;
  const request = await tx.supportRequest.findFirst({
    where: { id: requestId, ...scope },
    select: {
      id: true,
      reference: true,
      status: true,
      resolvedAt: true,
      clinicId: true,
      escalatedAt: true,
      requester: { select: notifications.NOTIFY_USER_SELECT },
    },
  });
  if (!request) throw notFound();
  return request;
}

function tellPatient(tx, request, title, message) {
  return notifications.notify(tx, {
    user: request.requester,
    type: 'SUPPORT_REPLY',
    title,
    message,
  });
}

// GET /api/support/staff/requests?status=&type=&escalated=&page=
async function listForStaff(actor, { status, type, escalated, page = 1 } = {}) {
  const where = {
    ...scopeOf(actor),
    ...(status ? { status } : {}),
    ...(type ? { type } : {}),
    // FR-SUP-13: administrators see escalated requests in a separate list.
    ...(escalated ? { escalatedAt: { not: null } } : {}),
  };
  const [rows, total, open] = await Promise.all([
    prisma.supportRequest.findMany({
      where,
      orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        id: true,
        reference: true,
        type: true,
        subject: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        escalatedAt: true,
        clinic: { select: { name: true } },
        requester: { select: { fullName: true } },
      },
    }),
    prisma.supportRequest.count({ where }),
    prisma.supportRequest.count({ where: { ...scopeOf(actor), status: 'OPEN' } }),
  ]);
  return {
    items: rows.map((r) => ({
      id: r.id,
      reference: r.reference,
      type: r.type,
      subject: r.subject,
      status: r.status,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
      escalated: r.escalatedAt !== null,
      clinic: r.clinic?.name ?? null,
      patientName: r.requester.fullName,
    })),
    total,
    open,
    page,
    pageSize: PAGE_SIZE,
  };
}

// GET /api/support/staff/requests/:requestId - the whole conversation in date order.
async function getForStaff(actor, requestId) {
  const row = await prisma.supportRequest.findFirst({
    where: { id: requestId, ...scopeOf(actor) },
    select: {
      id: true,
      reference: true,
      type: true,
      subject: true,
      description: true,
      status: true,
      createdAt: true,
      resolvedAt: true,
      escalatedAt: true,
      userId: true,
      clinic: { select: { name: true } },
      appointment: { select: { reference: true, lastTimeSlot: { select: { startsAt: true } } } },
      requester: { select: { fullName: true } },
      replies: {
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        select: {
          id: true,
          message: true,
          createdAt: true,
          authorUserId: true,
          author: { select: { fullName: true, role: { select: { code: true } } } },
        },
      },
    },
  });
  if (!row) throw notFound();
  return {
    id: row.id,
    reference: row.reference,
    type: row.type,
    subject: row.subject,
    description: row.description,
    status: row.status,
    createdAt: row.createdAt,
    resolvedAt: row.resolvedAt,
    escalated: row.escalatedAt !== null,
    clinic: row.clinic?.name ?? null,
    appointment: row.appointment
      ? { reference: row.appointment.reference, startsAt: row.appointment.lastTimeSlot.startsAt }
      : null,
    patientName: row.requester.fullName,
    nextStatuses: TRANSITIONS[row.status],
    replies: row.replies.map((r) => ({
      id: r.id,
      author: r.authorUserId === row.userId ? row.requester.fullName : r.author.fullName,
      fromPatient: r.authorUserId === row.userId,
      message: r.message,
      createdAt: r.createdAt,
    })),
  };
}

// POST /api/support/requests/:requestId/replies (FR-SUP-07, FR-SUP-08)
async function addReply(actor, requestId, message, { ip } = {}) {
  const result = await prisma.$transaction(async (tx) => {
    const request = await loadForChange(tx, actor, requestId);
    if (request.status === 'CLOSED') {
      throw httpError(409, 'REQUEST_CLOSED', 'This request is closed. Please send a new request.');
    }
    const reply = await tx.supportReply.create({
      data: { supportRequestId: request.id, authorUserId: actor.userId, message },
      select: { id: true, createdAt: true },
    });

    const fromStaff = STAFF.includes(actor.role);
    const status = fromStaff && request.status === 'OPEN' ? 'IN_PROGRESS' : request.status;
    // Also moves updatedAt, so the staff list shows recent activity first.
    await tx.supportRequest.update({ where: { id: request.id }, data: { status } });
    if (fromStaff) {
      await tellPatient(
        tx,
        request,
        'Reply to your support request',
        `ChronoCare staff replied to your support request ${request.reference}. ` +
          'Log in to read it.',
      );
    }
    await auditRow(tx, 'SUPPORT_REPLY_ADDED', actor, ip, request.id);
    return { id: reply.id, createdAt: reply.createdAt, status };
  });
  notifications.deliverSoon();
  return result;
}

// resolvedAt starts the 7-day reopen window. Closing keeps it; going back to work clears it.
function resolvedAtAfter(status, current, now) {
  if (status === 'RESOLVED') return now;
  if (status === 'CLOSED') return current;
  return null;
}

// PATCH /api/support/requests/:requestId/status (FR-SUP-07)
async function changeStatus(actor, requestId, status, { ip } = {}, now = new Date()) {
  if (!STAFF.includes(actor?.role)) throw notFound();
  const result = await prisma.$transaction(async (tx) => {
    const request = await loadForChange(tx, actor, requestId);
    if (!TRANSITIONS[request.status].includes(status)) {
      throw httpError(
        409,
        'INVALID_STATUS_CHANGE',
        `A ${STATUS_WORDS[request.status]} request cannot be changed to ${STATUS_WORDS[status]}.`,
      );
    }
    await tx.supportRequest.update({
      where: { id: request.id },
      data: { status, resolvedAt: resolvedAtAfter(status, request.resolvedAt, now) },
    });
    await auditRow(tx, `SUPPORT_STATUS_${status}`, actor, ip, request.id);
    await tellPatient(
      tx,
      request,
      'Your support request was updated',
      `Your support request ${request.reference} is now ${STATUS_WORDS[status]}.` +
        (status === 'RESOLVED'
          ? ` If it is not sorted out, you can reopen it within ${REOPEN_DAYS} days.`
          : ''),
    );
    return { id: request.id, status };
  });
  notifications.deliverSoon();
  return result;
}

// POST /api/support/requests/:requestId/reopen (FR-SUP-10): the patient, within 7 days.
async function reopen(actor, requestId, { ip } = {}, now = new Date()) {
  if (actor?.role !== 'PATIENT') throw notFound();
  return prisma.$transaction(async (tx) => {
    const request = await loadForChange(tx, actor, requestId);
    if (request.status !== 'RESOLVED') {
      throw httpError(409, 'NOT_RESOLVED', 'Only a resolved request can be reopened.');
    }
    if (
      !request.resolvedAt ||
      now.getTime() - request.resolvedAt.getTime() > REOPEN_DAYS * DAY_MS
    ) {
      throw httpError(
        409,
        'REOPEN_WINDOW_PASSED',
        `A request can be reopened within ${REOPEN_DAYS} days of being resolved. Please send a new request.`,
      );
    }
    await tx.supportRequest.update({
      where: { id: request.id },
      data: { status: 'OPEN', resolvedAt: null },
    });
    await auditRow(tx, 'SUPPORT_REQUEST_REOPENED', actor, ip, request.id);
    return { id: request.id, status: 'OPEN' };
  });
}

// POST /api/support/requests/:requestId/escalate (FR-SUP-13, Could): a receptionist hands
// the request to the administrators, who see it in their "Escalated" list.
async function escalate(actor, requestId, { ip } = {}, now = new Date()) {
  if (actor?.role !== 'RECEPTIONIST') throw notFound();
  const result = await prisma.$transaction(async (tx) => {
    const request = await loadForChange(tx, actor, requestId);
    if (request.status === 'CLOSED') {
      throw httpError(409, 'REQUEST_CLOSED', 'A closed request cannot be escalated.');
    }
    if (request.escalatedAt) {
      throw httpError(409, 'ALREADY_ESCALATED', 'This request is already with the administrators.');
    }
    await tx.supportRequest.update({
      where: { id: request.id },
      data: { escalatedAt: now, escalatedByUserId: actor.userId },
    });
    await auditRow(tx, 'SUPPORT_REQUEST_ESCALATED', actor, ip, request.id);
    const admins = await tx.user.findMany({
      where: { isActive: true, role: { code: 'ADMIN' } },
      select: notifications.NOTIFY_USER_SELECT,
    });
    for (const admin of admins) {
      await notifications.notify(tx, {
        user: admin,
        type: 'SYSTEM',
        title: 'Support request escalated',
        message: `Reception escalated support request ${request.reference} to the administrators.`,
        email: false,
      });
    }
    return { id: request.id, escalated: true };
  });
  return result;
}

// FR-SUP-10: RESOLVED for more than 7 days -> CLOSED. Runs from the job in server.js.
async function closeOldResolved(now = new Date()) {
  const cutoff = new Date(now.getTime() - REOPEN_DAYS * DAY_MS);
  const due = await prisma.supportRequest.findMany({
    where: { status: 'RESOLVED', resolvedAt: { lt: cutoff } },
    select: { id: true },
    take: 500,
  });
  let closed = 0;
  for (const { id } of due) {
    await prisma.$transaction(async (tx) => {
      const { count } = await tx.supportRequest.updateMany({
        where: { id, status: 'RESOLVED', resolvedAt: { lt: cutoff } },
        data: { status: 'CLOSED' },
      });
      if (count === 1) {
        closed += 1;
        await auditRow(tx, 'SUPPORT_REQUEST_AUTO_CLOSED', null, null, id);
      }
    });
  }
  return closed;
}

// GET /api/faqs (FR-SUP-12, public): the questions and each clinic's contact details and
// opening hours.
async function helpPage() {
  const [faqs, clinics] = await Promise.all([
    prisma.faqEntry.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
      select: { id: true, question: true, answer: true },
    }),
    prisma.clinic.findMany({
      where: { isActive: true },
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        address: true,
        city: true,
        phoneNumber: true,
        email: true,
        openingHours: {
          orderBy: { weekday: 'asc' },
          select: { weekday: true, opensAt: true, closesAt: true, isClosed: true },
        },
      },
    }),
  ]);
  return { faqs, clinics };
}

module.exports = {
  TRANSITIONS,
  REOPEN_DAYS,
  scopeOf,
  listForStaff,
  getForStaff,
  addReply,
  changeStatus,
  reopen,
  escalate,
  closeOldResolved,
  helpPage,
};
