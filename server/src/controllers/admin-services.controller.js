// HTTP only for healthcare service management (CC-46). The service does the work.
const { httpError } = require('../lib/http-error');
const services = require('../services/admin-services.service');
const { listServicesQuery } = require('../schemas/admin-services.schema');
const { idParam } = require('../schemas/admin-doctors.schema');

// Runs an async handler and passes any error to the error handler.
const handle = (fn) => async (req, res, next) => {
  try {
    await fn(req, res);
  } catch (err) {
    next(err);
  }
};

// :id must be a positive whole number; anything else is "not found".
function serviceId(req) {
  const parsed = idParam.safeParse(req.params.id);
  if (!parsed.success) throw httpError(404, 'NOT_FOUND', 'Service not found.');
  return parsed.data;
}

const ctx = (req) => ({ actor: req.user, ip: req.ip });

const listServices = handle(async (req, res) => {
  const parsed = listServicesQuery.safeParse(req.query);
  if (!parsed.success) {
    throw httpError(400, 'VALIDATION_ERROR', 'Check the search and filters.');
  }
  res.json(await services.listServices(parsed.data));
});
const formOptions = handle(async (req, res) => res.json(await services.formOptions()));
const getService = handle(async (req, res) => res.json(await services.getService(serviceId(req))));
const createService = handle(async (req, res) =>
  res.status(201).json(await services.createService(req.body, ctx(req))),
);
const updateService = handle(async (req, res) =>
  res.json(await services.updateService(serviceId(req), req.body, ctx(req))),
);
const setDoctors = handle(async (req, res) =>
  res.json(await services.setDoctors(serviceId(req), req.body, ctx(req))),
);
const deactivateService = handle(async (req, res) =>
  res.json(await services.deactivateService(serviceId(req), ctx(req))),
);
const reactivateService = handle(async (req, res) =>
  res.json(await services.reactivateService(serviceId(req), ctx(req))),
);
const affectedAppointments = handle(async (req, res) =>
  res.json(await services.affectedAppointments(serviceId(req))),
);

module.exports = {
  listServices,
  formOptions,
  getService,
  createService,
  updateService,
  setDoctors,
  deactivateService,
  reactivateService,
  affectedAppointments,
};
