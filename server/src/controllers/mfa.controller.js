// HTTP only for the administrator second factor (CC-91). The service does the work.
const { clearMfaCookie } = require('../lib/mfa-cookie');
const session = require('../lib/session');
const mfa = require('../services/mfa.service');

const handle = (fn) => async (req, res, next) => {
  try {
    await fn(req, res);
  } catch (err) {
    next(err);
  }
};

const status = handle(async (req, res) => res.json(await mfa.status(req.user)));
const startSetup = handle(async (req, res) =>
  res.json(await mfa.startSetup(req.user, { ip: req.ip })),
);
const confirmSetup = handle(async (req, res) =>
  res.json(await mfa.confirmSetup(req.user, req.body.code, { ip: req.ip })),
);
const resetSetup = handle(async (req, res) => {
  await mfa.resetSetup(req.user, req.body.password, { ip: req.ip });
  res.status(204).end();
});

// POST /api/auth/mfa/verify -> 200 { role } and a NEW cc_session cookie (SEC-SES-04).
const verify = handle(async (req, res) => {
  const { cookie, role } = await mfa.verify(req.mfaChallenge, req.body, {
    ip: req.ip,
    userAgent: req.get('User-Agent'),
  });
  clearMfaCookie(res);
  session.setSessionCookie(res, cookie);
  res.json({ role });
});

module.exports = { status, startSetup, confirmSetup, resetSetup, verify };
