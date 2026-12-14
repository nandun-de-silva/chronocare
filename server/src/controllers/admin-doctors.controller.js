// HTTP only for doctor management (CC-45): doctors, their affected appointments (UC-40)
// and the specialisation and consultation-type lists (UC-43). The services do the work.
const { httpError } = require('../lib/http-error');
const doctors = require('../services/admin-doctors.service');
const affected = require('../services/affected-appointments.service');
const lookups = require('../services/admin-lookups.service');
const {
  listDoctorsQuery,
  idParam,
  reassignOptionsQuery,
} = require('../schemas/admin-doctors.schema');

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

// Who is doing it, for the audit log.
const ctx = (req) => ({ actor: req.user, ip: req.ip });

// Doctors (CC-75 11.2)
const listDoctors = handle(async (req, res) => {
  const parsed = listDoctorsQuery.safeParse(req.query);
  if (!parsed.success) {
    throw httpError(400, 'VALIDATION_ERROR', 'Check the search and filters.');
  }
  res.json(await doctors.listDoctors(parsed.data));
});
const formOptions = handle(async (req, res) => res.json(await doctors.formOptions()));
const getDoctor = handle(async (req, res) =>
  res.json(await doctors.getDoctor(idOf(req, 'Doctor'))),
);
const createDoctor = handle(async (req, res) =>
  res.status(201).json(await doctors.createDoctor(req.body, ctx(req))),
);
// PATCH and the three PUT routes all go through updateDoctor (one transaction each).
const updateDoctor = handle(async (req, res) =>
  res.json(await doctors.updateDoctor(idOf(req, 'Doctor'), req.body, ctx(req))),
);
const deactivateDoctor = handle(async (req, res) =>
  res.json(await doctors.deactivateDoctor(idOf(req, 'Doctor'), ctx(req))),
);
const reactivateDoctor = handle(async (req, res) =>
  res.json(await doctors.reactivateDoctor(idOf(req, 'Doctor'), ctx(req))),
);
const doctorAffected = handle(async (req, res) =>
  res.json(await doctors.affectedAppointments(idOf(req, 'Doctor'))),
);

// Affected appointments (UC-40)
const cancelAppointment = handle(async (req, res) =>
  res.json(await affected.cancelByClinic(idOf(req, 'Appointment'), req.body, ctx(req))),
);
const reassignOptions = handle(async (req, res) => {
  const parsed = reassignOptionsQuery.safeParse(req.query);
  if (!parsed.success) throw httpError(400, 'VALIDATION_ERROR', 'Check the filters.');
  res.json(await affected.reassignOptions(idOf(req, 'Appointment'), parsed.data));
});
const reassignAppointment = handle(async (req, res) =>
  res.json(await affected.reassign(idOf(req, 'Appointment'), req.body, ctx(req))),
);

// Specialisations and consultation types (UC-43). The list name comes from the route.
const listItems = (kind) => handle(async (req, res) => res.json(await lookups.listItems(kind)));
const addItem = (kind) =>
  handle(async (req, res) => res.status(201).json(await lookups.addItem(kind, req.body, ctx(req))));
const updateItem = (kind) =>
  handle(async (req, res) =>
    res.json(await lookups.updateItem(kind, idOf(req, 'Item'), req.body, ctx(req))),
  );

module.exports = {
  listDoctors,
  formOptions,
  getDoctor,
  createDoctor,
  updateDoctor,
  deactivateDoctor,
  reactivateDoctor,
  doctorAffected,
  cancelAppointment,
  reassignOptions,
  reassignAppointment,
  listItems,
  addItem,
  updateItem,
};
