// Controllers handle HTTP only: read the request, call a service, send the response.
// They contain no business logic and never talk to the database directly.
const healthService = require('../services/health.service');

async function getHealth(req, res, next) {
  try {
    const status = await healthService.getStatus();
    res.status(200).json(status);
  } catch (err) {
    next(err); // pass errors to errorHandler.js
  }
}

module.exports = { getHealth };
