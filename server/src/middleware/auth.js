// Login and role checks for protected routes (CC-34). Design: CC-30 3.3 and 5.2.
// requireAuth runs for EVERY route on the protected router (routes/index.js), so a
// route cannot be left unprotected by forgetting to add it (SEC-AC-01).
const audit = require('../lib/audit');
const session = require('../lib/session');
const { httpError } = require('../lib/http-error');

// 401 when there is no valid session. The same answer for every reason (no cookie,
// bad signature, logged out, idle, expired, deactivated), so it reveals nothing.
async function requireAuth(req, res, next) {
  try {
    const current = await session.loadSession(req);
    if (!current) {
      session.clearSessionCookie(res);
      return next(httpError(401, 'NOT_AUTHENTICATED', 'Please log in.'));
    }
    // userId, role, patientId, doctorId, clinicIds (CC-30 3.4). The role comes from
    // the database on this request, never from the cookie (SEC-AC-04).
    req.user = current.user;
    req.sessionId = current.sessionId;
    // Tells the React app this request counted as activity, so its idle timer restarts.
    res.set('X-Session-Active', '1');
    return next();
  } catch (err) {
    return next(err);
  }
}

// 403 when the user's role is not in the list. Nothing is changed, and the refusal
// is audited as ACCESS_DENIED (FR-RBAC-04, SEC-LOG-01). Use after requireAuth.
function requireRole(...roles) {
  return async (req, res, next) => {
    if (req.user && roles.includes(req.user.role)) return next();
    try {
      await audit.record('ACCESS_DENIED', {
        userId: req.user?.userId ?? null,
        recordType: 'Route',
        recordId: `${req.method} ${req.originalUrl.split('?')[0]}`.slice(0, 100),
        ip: req.ip,
      });
    } catch {
      // The audit is best-effort (lib/audit.js). If it fails, the request must still
      // be refused with 403, never turned into a 500 or let through.
    }
    return next(httpError(403, 'ACCESS_DENIED', 'Access denied.'));
  };
}

module.exports = { requireAuth, requireRole };
