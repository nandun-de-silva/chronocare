// HTTP only: pass the cleaned body to the service and send its answer.
const registerService = require('../services/register.service');

async function register(req, res, next) {
  try {
    const result = await registerService.registerPatient(req.body, { ip: req.ip });
    res.status(202).json(result);
  } catch (err) {
    next(err);
  }
}

module.exports = { register };
