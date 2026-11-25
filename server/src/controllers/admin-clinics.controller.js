// HTTP only for clinic and doctor schedule management (CC-55). The services do the work.
const { httpError } = require('../lib/http-error');
const clinics = require('../services/admin-clinics.service');
const schedules = require('../services/admin-schedules.service');
const { idParam } = require('../schemas/admin-doctors.schema');
const {
  listClinicsQuery,
  sessionsQuery,
  affectedQuery,
} = require('../schemas/admin-clinics.schema');

// Runs an async handler and passes any error to the error handler.
const handle = (fn) => async (req, res, next) => {
  try {
    await fn(req, res);
  } catch (err) {
    next(err);
  }
};

// :id must be a positive whole number; anything else is "not found".
function idOf(req, what) {
  const parsed = idParam.safeParse(req.params.id);
  if (!parsed.success) throw httpError(404, 'NOT_FOUND', `${what} not found.`);
  return parsed.data;
}

function query(schema, req) {
  const parsed = schema.safeParse(req.query);
  if (!parsed.success) throw httpError(400, 'VALIDATION_ERROR', 'Check the search and filters.');
  return parsed.data;
}

// Who is doing it, for the audit log.
const ctx = (req) => ({ actor: req.user, ip: req.ip });

// Clinics (UC-42, CC-75 11.4)
const listClinics = handle(async (req, res) =>
  res.json(await clinics.listClinics(query(listClinicsQuery, req))),
);
const getClinic = handle(async (req, res) =>
  res.json(await clinics.getClinic(idOf(req, 'Clinic'))),
);
const createClinic = handle(async (req, res) =>
  res.status(201).json(await clinics.createClinic(req.body, ctx(req))),
);
const updateClinic = handle(async (req, res) =>
  res.json(await clinics.updateClinic(idOf(req, 'Clinic'), req.body, ctx(req))),
);
const deactivateClinic = handle(async (req, res) =>
  res.json(await clinics.deactivateClinic(idOf(req, 'Clinic'), ctx(req))),
);
const reactivateClinic = handle(async (req, res) =>
  res.json(await clinics.reactivateClinic(idOf(req, 'Clinic'), ctx(req))),
);
const clinicAffected = handle(async (req, res) =>
  res.json(await clinics.affectedAppointments(idOf(req, 'Clinic'))),
);

// Doctor schedules (UC-44, CC-75 6)
const listSessions = handle(async (req, res) =>
  res.json(await schedules.listSessions(idOf(req, 'Doctor'), query(sessionsQuery, req))),
);
const createSession = handle(async (req, res) =>
  res.status(201).json(await schedules.createSession(req.body, ctx(req))),
);
const updateSession = handle(async (req, res) =>
  res.json(await schedules.updateSession(idOf(req, 'Session'), req.body, ctx(req))),
);
const removeSession = handle(async (req, res) =>
  res.json(await schedules.removeSession(idOf(req, 'Session'), ctx(req))),
);
const sessionAffected = handle(async (req, res) =>
  res.json(await schedules.affectedAppointments(idOf(req, 'Session'), query(affectedQuery, req))),
);

module.exports = {
  listClinics,
  getClinic,
  createClinic,
  updateClinic,
  deactivateClinic,
  reactivateClinic,
  clinicAffected,
  listSessions,
  createSession,
  updateSession,
  removeSession,
  sessionAffected,
};
