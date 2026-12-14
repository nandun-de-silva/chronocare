// HTTP only for reception (CC-54). The receptionist and their clinics come from the
// session (req.user), never from the request. The service does the work and the checks.
const { httpError } = require('../lib/http-error');
const reception = require('../services/reception.service');
const {
  idString,
  dayQuery,
  scheduleQuery,
  searchQuery,
  walkInSchema,
  bookingSchema,
} = require('../schemas/reception.schema');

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
  const id = idString.safeParse(req.params.appointmentId);
  // A malformed ID gets the same answer as another clinic's appointment.
  if (!id.success) throw httpError(404, 'NOT_FOUND', 'Appointment not found.');
  return id.data;
}

const day = handle(async (req, res) => {
  res.json(await reception.dayView(req.user, parse(dayQuery, req.query, 'Check the filters.')));
});

const schedules = handle(async (req, res) => {
  res.json(await reception.schedules(req.user, parse(scheduleQuery, req.query, 'Check the date.')));
});

const searchPatients = handle(async (req, res) => {
  const { q } = parse(searchQuery, req.query, 'Type at least 2 characters.');
  res.json({ data: await reception.searchPatients(req.user, q, { ip: req.ip }) });
});

const registerWalkIn = handle(async (req, res) => {
  const input = parse(walkInSchema, req.body, 'Please correct the highlighted fields.');
  res.status(201).json({ data: await reception.registerWalkIn(req.user, input, { ip: req.ip }) });
});

const doctors = handle(async (req, res) => {
  res.json({ data: await reception.doctorsForBooking(req.user) });
});

const book = handle(async (req, res) => {
  const input = parse(bookingSchema, req.body, 'Choose a patient, doctor, service and time.');
  res.status(201).json({ data: await reception.bookForPatient(req.user, input, { ip: req.ip }) });
});

const getAppointment = handle(async (req, res) => {
  res.json({ data: await reception.getAppointment(req.user, appointmentId(req), { ip: req.ip }) });
});

const markArrived = handle(async (req, res) => {
  res.json({ data: await reception.markArrived(req.user, appointmentId(req), { ip: req.ip }) });
});

const undoArrival = handle(async (req, res) => {
  res.json({ data: await reception.undoArrival(req.user, appointmentId(req), { ip: req.ip }) });
});

const complete = handle(async (req, res) => {
  res.json({ data: await reception.complete(req.user, appointmentId(req), { ip: req.ip }) });
});

module.exports = {
  day,
  schedules,
  searchPatients,
  registerWalkIn,
  doctors,
  book,
  getAppointment,
  markArrived,
  undoArrival,
  complete,
};
