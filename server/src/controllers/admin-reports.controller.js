// HTTP only for the administrator reports (CC-56). The service does the work.
const { httpError } = require('../lib/http-error');
const reports = require('../services/admin-reports.service');
const { reportQuery, REPORT_TYPES } = require('../schemas/admin-reports.schema');

// Runs an async handler and passes any error to the error handler.
const handle = (fn) => async (req, res, next) => {
  try {
    await fn(req, res);
  } catch (err) {
    next(err);
  }
};

const listReports = handle(async (req, res) => res.json(reports.listReports()));

const generate = handle(async (req, res) => {
  if (!REPORT_TYPES.includes(req.params.type)) {
    throw httpError(404, 'NOT_FOUND', 'Report not found.');
  }
  const parsed = reportQuery.safeParse(req.query);
  if (!parsed.success) {
    throw httpError(
      400,
      'VALIDATION_ERROR',
      'Check the report filters.',
      parsed.error.flatten().fieldErrors,
    );
  }
  res.json(await reports.generate(req.params.type, parsed.data));
});

module.exports = { listReports, generate };
