// HTTP only for administrator routes.
const audit = require('../lib/audit');
const { httpError } = require('../lib/http-error');
const adminUsers = require('../services/admin-users.service');
const auditLogService = require('../services/audit-log.service');
const { auditLogQuery } = require('../schemas/audit-log.schema');
const { listUsersQuery, userIdParam } = require('../schemas/admin-users.schema');

// Shown only to administrators; the public /api/health never shows it (CC-30 8).
// Any auditFailures above 0 should be investigated in the server log (AUDIT_WRITE_FAILED).
function systemStatus(req, res) {
  res.json({
    auditFailures: audit.failureCount(),
    uptimeSeconds: Math.round(process.uptime()),
  });
}

// Runs an async handler and passes any error to the error handler.
const handle = (fn) => async (req, res, next) => {
  try {
    await fn(req, res);
  } catch (err) {
    next(err);
  }
};

// :id must be a positive whole number; anything else is "not found".
function userId(req) {
  const parsed = userIdParam.safeParse(req.params.id);
  if (!parsed.success) throw httpError(404, 'NOT_FOUND', 'User not found.');
  return parsed.data;
}

// Who is doing it, for the audit log.
const ctx = (req) => ({ actor: req.user, ip: req.ip });

// GET /api/admin/audit-log (CC-57, UC-07).
const auditLog = handle(async (req, res) => {
  const parsed = auditLogQuery.safeParse(req.query);
  if (!parsed.success) {
    throw httpError(
      400,
      'VALIDATION_ERROR',
      'Check the search and filters.',
      parsed.error.flatten().fieldErrors,
    );
  }
  res.json(await auditLogService.listAuditLog(parsed.data));
});

const listUsers = handle(async (req, res) => {
  const parsed = listUsersQuery.safeParse(req.query);
  if (!parsed.success) {
    throw httpError(400, 'VALIDATION_ERROR', 'Check the search and filters.');
  }
  res.json(await adminUsers.listUsers(parsed.data));
});

const getUser = handle(async (req, res) => res.json(await adminUsers.getUser(userId(req))));
const listClinics = handle(async (req, res) => res.json(await adminUsers.listClinics()));
const createUser = handle(async (req, res) =>
  res.status(201).json(await adminUsers.createStaff(req.body, ctx(req))),
);
const updateUser = handle(async (req, res) =>
  res.json(await adminUsers.updateDetails(userId(req), req.body, ctx(req))),
);
const changeRole = handle(async (req, res) =>
  res.json(await adminUsers.changeRole(userId(req), req.body, ctx(req))),
);
const deactivate = handle(async (req, res) =>
  res.json(await adminUsers.deactivate(userId(req), ctx(req))),
);
const reactivate = handle(async (req, res) =>
  res.json(await adminUsers.reactivate(userId(req), ctx(req))),
);
const setClinics = handle(async (req, res) =>
  res.json(await adminUsers.setClinics(userId(req), req.body, ctx(req))),
);
const unlock = handle(async (req, res) => res.json(await adminUsers.unlock(userId(req), ctx(req))));
const resendSetup = handle(async (req, res) =>
  res.status(202).json(await adminUsers.resendSetup(userId(req), ctx(req))),
);

module.exports = {
  auditLog,
  systemStatus,
  listUsers,
  getUser,
  listClinics,
  createUser,
  updateUser,
  changeRole,
  deactivate,
  reactivate,
  setClinics,
  unlock,
  resendSetup,
};
