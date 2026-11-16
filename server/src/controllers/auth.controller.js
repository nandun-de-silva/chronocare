// HTTP only: pass the cleaned body to the service and send its answer.
const registerService = require('../services/register.service');
const loginService = require('../services/login.service');
const emailVerification = require('../services/email-verification.service');
const passwordReset = require('../services/password-reset.service');
const session = require('../lib/session');

async function register(req, res, next) {
  try {
    const result = await registerService.registerPatient(req.body, { ip: req.ip });
    res.status(202).json(result);
  } catch (err) {
    next(err);
  }
}

// POST /api/auth/login -> 200 { role } and the cc_session cookie (CC-30 4.4).
async function login(req, res, next) {
  try {
    const { cookie, role } = await loginService.login(req.body, {
      ip: req.ip,
      userAgent: req.get('User-Agent'),
    });
    session.setSessionCookie(res, cookie);
    res.json({ role });
  } catch (err) {
    next(err);
  }
}

// POST /api/auth/logout -> 204. Ends the session on the server and clears the cookie
// (CC-30 4.5). Protected route: requireAuth has already checked the session (CC-34).
async function logout(req, res, next) {
  try {
    await loginService.logout({ sessionId: req.sessionId, user: req.user }, { ip: req.ip });
    session.clearSessionCookie(res);
    res.status(204).end();
  } catch (err) {
    next(err);
  }
}

// GET /api/auth/me -> the logged-in user (CC-75 3.6). No secrets in the answer.
// Protected route: without a valid session requireAuth has already answered 401.
function me(req, res) {
  const { userId, fullName, email, role, emailVerified } = req.user;
  res.json({ user: { id: userId, fullName, email, role, emailVerified } });
}

// POST /api/auth/verify-email -> 200, or 400 LINK_INVALID for any bad link (CC-38).
async function verifyEmail(req, res, next) {
  try {
    res.json(await emailVerification.verifyEmail(req.body.token, { ip: req.ip }));
  } catch (err) {
    next(err);
  }
}

// POST /api/auth/resend-verification -> 202 (new link sent) or 200 (already verified).
async function resendVerification(req, res, next) {
  try {
    const { status, body } = await emailVerification.resendVerification(req.user, { ip: req.ip });
    res.status(status).json(body);
  } catch (err) {
    next(err);
  }
}

// POST /api/auth/forgot-password -> 202, the same answer for every email (CC-39).
function forgotPassword(req, res) {
  res.status(202).json(passwordReset.requestPasswordReset(req.body.email, { ip: req.ip }));
}

// POST /api/auth/reset-password -> 200, 400 LINK_INVALID or 400 VALIDATION_ERROR (CC-39).
async function resetPassword(req, res, next) {
  try {
    res.json(await passwordReset.resetPassword(req.body, { ip: req.ip }));
  } catch (err) {
    next(err);
  }
}

module.exports = {
  register,
  login,
  logout,
  me,
  verifyEmail,
  resendVerification,
  forgotPassword,
  resetPassword,
};
