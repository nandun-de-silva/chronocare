// HTTP only for the patient's dashboard and own appointments (CC-51). The service does the work.
const { httpError } = require('../lib/http-error');
const dashboard = require('../services/patient-dashboard.service');
const { appointmentIdParam, appointmentListQuery } = require('../schemas/patient-dashboard.schema');

const handle = (fn) => async (req, res, next) => {
  try {
    await fn(req, res);
  } catch (err) {
    next(err);
  }
};

const getDashboard = handle(async (req, res) => res.json(await dashboard.getDashboard(req.user)));

const listAppointments = handle(async (req, res) => {
  const parsed = appointmentListQuery.safeParse(req.query);
  if (!parsed.success) {
    throw httpError(
      400,
      'VALIDATION_ERROR',
      'Check the filters.',
      parsed.error.flatten().fieldErrors,
    );
  }
  res.json(await dashboard.listAppointments(req.user, parsed.data));
});

const getAppointment = handle(async (req, res) => {
  const id = appointmentIdParam.safeParse(req.params.appointmentId);
  // A malformed ID gets the same answer as someone else's appointment.
  if (!id.success) throw httpError(404, 'NOT_FOUND', 'Appointment not found.');
  res.json(await dashboard.getAppointment(req.user, id.data));
});

module.exports = { getDashboard, listAppointments, getAppointment };
