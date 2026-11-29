// HTTP only for support replies, status changes, reopening, escalation and the help page
// (CC-52). The person and their clinics come from the session, never from the request.
const { httpError } = require('../lib/http-error');
const {
  requestIdParam,
  replySchema,
  statusSchema,
  staffListQuery,
} = require('../schemas/support.schema');
const staff = require('../services/support-staff.service');

const handle = (fn) => async (req, res, next) => {
  try {
    await fn(req, res);
  } catch (err) {
    next(err);
  }
};

function requestId(req) {
  const id = requestIdParam.safeParse(req.params.requestId);
  // A malformed ID gets the same answer as a request outside your scope.
  if (!id.success) throw httpError(404, 'NOT_FOUND', 'Support request not found.');
  return id.data;
}

function parse(schema, value, message) {
  const parsed = schema.safeParse(value ?? {});
  if (!parsed.success) {
    throw httpError(400, 'VALIDATION_ERROR', message, parsed.error.flatten().fieldErrors);
  }
  return parsed.data;
}

// GET /api/support/staff/requests
const list = handle(async (req, res) => {
  const query = parse(staffListQuery, req.query, 'Check the filters.');
  res.json(await staff.listForStaff(req.user, query));
});

// GET /api/support/staff/requests/:requestId
const get = handle(async (req, res) => {
  res.json({ data: await staff.getForStaff(req.user, requestId(req)) });
});

// POST /api/support/requests/:requestId/replies
const reply = handle(async (req, res) => {
  const { message } = parse(replySchema, req.body, 'Write your reply.');
  const data = await staff.addReply(req.user, requestId(req), message, { ip: req.ip });
  res.status(201).json({ data });
});

// PATCH /api/support/requests/:requestId/status
const changeStatus = handle(async (req, res) => {
  const { status } = parse(statusSchema, req.body, 'Choose a status.');
  res.json({ data: await staff.changeStatus(req.user, requestId(req), status, { ip: req.ip }) });
});

// POST /api/support/requests/:requestId/reopen
const reopen = handle(async (req, res) => {
  res.json({ data: await staff.reopen(req.user, requestId(req), { ip: req.ip }) });
});

// POST /api/support/requests/:requestId/escalate
const escalate = handle(async (req, res) => {
  res.json({ data: await staff.escalate(req.user, requestId(req), { ip: req.ip }) });
});

// GET /api/faqs (public)
const helpPage = handle(async (req, res) => {
  res.json({ data: await staff.helpPage() });
});

module.exports = { list, get, reply, changeStatus, reopen, escalate, helpPage };
