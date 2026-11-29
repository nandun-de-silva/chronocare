// HTTP only for patient support requests (CC-44). The service does the work.
const { httpError } = require('../lib/http-error');
const { requestIdParam } = require('../schemas/support.schema');
const support = require('../services/support.service');

// Runs an async handler and passes any error to the error handler.
const handle = (fn) => async (req, res, next) => {
  try {
    await fn(req, res);
  } catch (err) {
    next(err);
  }
};

// Identity always comes from the session, never from the request body.
function patient(req) {
  if (!req.user.patientId) {
    throw httpError(403, 'PATIENT_PROFILE_REQUIRED', 'A patient profile is required.');
  }
  return req.user;
}

const createRequest = handle(async (req, res) => {
  const data = await support.createRequest(req.body, { actor: patient(req), ip: req.ip });
  res.status(201).json({ data });
});

const listRequests = handle(async (req, res) => {
  res.json({ data: await support.listRequests(patient(req)) });
});

const getRequest = handle(async (req, res) => {
  const actor = patient(req);
  const id = requestIdParam.safeParse(req.params.requestId);
  if (!id.success) throw httpError(404, 'NOT_FOUND', 'Support request not found.');
  res.json({ data: await support.getRequest(id.data, actor) });
});

const listAppointmentOptions = handle(async (req, res) => {
  res.json({ data: await support.listAppointmentOptions(patient(req)) });
});

module.exports = { createRequest, listRequests, getRequest, listAppointmentOptions };
