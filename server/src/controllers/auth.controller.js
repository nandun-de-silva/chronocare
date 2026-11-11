// HTTP only: pass the cleaned body to the service and send its answer.
const registerService = require('../services/register.service');
const loginService = require('../services/login.service');
const session = require('../lib/session');
const { httpError } = require('../lib/http-error');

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
// (CC-30 4.5). Answers 204 even without a valid session, so logging out twice is harmless.
async function logout(req, res, next) {
  try {
    await loginService.logout(await session.loadSession(req), { ip: req.ip });
    session.clearSessionCookie(res);
    res.status(204).end();
  } catch (err) {
    next(err);
  }
}

// GET /api/auth/me -> the logged-in user, or 401 (CC-75 3.6). No secrets in the answer.
async function me(req, res, next) {
  try {
    const current = await session.loadSession(req);
    if (!current) {
      session.clearSessionCookie(res);
      throw httpError(401, 'NOT_AUTHENTICATED', 'Please log in.');
    }
    const { userId, fullName, email, role, emailVerified } = current.user;
    res.json({ user: { id: userId, fullName, email, role, emailVerified } });
  } catch (err) {
    next(err);
  }
}

module.exports = { register, login, logout, me };
