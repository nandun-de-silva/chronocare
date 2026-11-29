// HTTP only for reschedule and cancel (CC-48). The service does the work and the checks.
// The person and their scope come from the session (req.user), never from the body.
const { httpError } = require('../lib/http-error');
const changes = require('../services/appointment-change.service');
const {
  appointmentIdParam,
  cancelBody,
  rescheduleBody,
} = require('../schemas/appointment-change.schema');

const handle = (fn) => async (req, res, next) => {
  try {
    await fn(req, res);
  } catch (err) {
    next(err);
  }
};

function parse(schema, value, message) {
  const parsed = schema.safeParse(value ?? {});
  if (!parsed.success) {
    throw httpError(400, 'VALIDATION_ERROR', message, parsed.error.flatten().fieldErrors);
  }
  return parsed.data;
}

function appointmentId(req) {
  const id = appointmentIdParam.safeParse(req.params.appointmentId);
  // A malformed ID gets the same answer as someone else's appointment.
  if (!id.success) throw httpError(404, 'NOT_FOUND', 'Appointment not found.');
  return id.data;
}

// PATCH /api/appointments/:appointmentId/reschedule
const reschedule = handle(async (req, res) => {
  const id = appointmentId(req);
  const body = parse(rescheduleBody, req.body, 'Choose a new time.');
  res.json(
    await changes.reschedule({
      actor: req.user,
      ip: req.ip,
      appointmentId: id,
      newTimeSlotId: body.newTimeSlotId,
      reason: body.reason,
    }),
  );
});

// POST /api/appointments/:appointmentId/cancel
const cancel = handle(async (req, res) => {
  const id = appointmentId(req);
  const body = parse(cancelBody, req.body, 'Choose or type a reason.');
  res.json(
    await changes.cancel({ actor: req.user, ip: req.ip, appointmentId: id, reason: body.reason }),
  );
});

module.exports = { reschedule, cancel };
