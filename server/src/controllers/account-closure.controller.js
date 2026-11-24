// HTTP only for account closure (CC-93). The service does the work.
const { httpError } = require('../lib/http-error');
const closure = require('../services/account-closure.service');

const handle = (fn) => async (req, res, next) => {
  try {
    await fn(req, res);
  } catch (err) {
    next(err);
  }
};

const status = handle(async (req, res) => res.json(await closure.closureStatus(req.user)));
const request = handle(async (req, res) =>
  res.status(202).json(await closure.requestClosure(req.user, { ip: req.ip })),
);
const listRequests = handle(async (req, res) => res.json(await closure.listRequests()));
const close = handle(async (req, res) => {
  if (!/^[1-9]\d{0,8}$/.test(req.params.id)) {
    throw httpError(404, 'NOT_FOUND', 'Patient account not found.');
  }
  res.json(await closure.closeAccount(Number(req.params.id), { actor: req.user, ip: req.ip }));
});

module.exports = { status, request, listRequests, close };
