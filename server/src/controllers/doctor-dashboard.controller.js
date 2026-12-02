'use strict';

// HTTP controller for the authenticated doctor's dashboard (CC-49).
const { httpError } = require('../lib/http-error');
const { doctorDashboardService } = require('../services/doctor-dashboard.service');
const { doctorDashboardQuery } = require('../schemas/doctor-dashboard.schema');

const handle = (fn) => async (req, res, next) => {
  try {
    await fn(req, res);
  } catch (err) {
    next(err);
  }
};

const getDashboard = handle(async (req, res) => {
  const parsed = doctorDashboardQuery.safeParse(req.query);

  if (!parsed.success) {
    throw httpError(
      400,
      'VALIDATION_ERROR',
      'Check the dashboard filters.',
      parsed.error.flatten().fieldErrors,
    );
  }

  // The doctor ID comes only from the authenticated session.
  // A client cannot request another doctor's dashboard by changing an ID.
  const result = await doctorDashboardService.getDashboard({
    doctorId: req.user?.doctorId,
    ...parsed.data,
  });

  res.json(result);
});

// CC-106 (FR-DOC-03): one of the doctor's own appointments with permitted patient details.
const getAppointment = handle(async (req, res) => {
  const result = await doctorDashboardService.getAppointment({
    doctorId: req.user?.doctorId,
    appointmentId: req.params.appointmentId,
    actor: req.user,
    ip: req.ip,
  });

  res.json({ success: true, data: result });
});

const completeAppointment = handle(async (req, res) => {
  const result = await doctorDashboardService.completeAppointment({
    doctorId: req.user?.doctorId,
    appointmentId: req.params.appointmentId,
    actor: req.user,
    ip: req.ip,
  });

  res.json({
    success: true,
    data: result,
  });
});

module.exports = {
  getDashboard,
  getAppointment,
  completeAppointment,
};
