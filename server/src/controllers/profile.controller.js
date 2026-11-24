// HTTP only for the patient's own profile (CC-50). The service does the work.
const profile = require('../services/profile.service');

const handle = (fn) => async (req, res, next) => {
  try {
    await fn(req, res);
  } catch (err) {
    next(err);
  }
};

const get = handle(async (req, res) => res.json(await profile.getProfile(req.user)));
const update = handle(async (req, res) =>
  res.json(await profile.updateProfile(req.user, req.body, { ip: req.ip })),
);

module.exports = { get, update };
