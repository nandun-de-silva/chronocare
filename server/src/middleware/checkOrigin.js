// CSRF protection for every request that can change data (CC-9 SEC-IN-05, CC-30 section 7).
// Based on the OWASP Cross-Site Request Forgery Prevention Cheat Sheet. Two checks here,
// plus the SameSite=Lax session cookie added in CC-33. There is no Referer fallback:
// ChronoCare sends Referrer-Policy: no-referrer, so Referer cannot be relied on.
const env = require('../config/env');
const { httpError } = require('../lib/http-error');

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']); // never change data

function checkOrigin(req, res, next) {
  if (SAFE_METHODS.has(req.method)) return next();

  // (a) Custom header. Another website cannot add it without a CORS preflight,
  // and CORS only allows CLIENT_ORIGIN. Works even when a browser leaves out Origin.
  const hasHeader = req.get('X-ChronoCare-Request') === '1';

  // (b) Origin, when the browser sends it, must be exactly our site.
  // A different origin or the value "null" (sandboxed pages, some redirects) is refused.
  const origin = req.get('Origin');
  const originOk = origin === undefined || origin === env.CLIENT_ORIGIN;

  if (hasHeader && originOk) return next();

  // Log enough to investigate, never cookies or the body.
  console.warn(
    `CSRF check refused ${req.method} ${req.originalUrl} from ${req.ip} (origin: ${origin ?? 'none'}, header: ${hasHeader ? 'yes' : 'no'})`,
  );
  return next(httpError(403, 'REQUEST_REFUSED', 'Request refused.'));
}

module.exports = checkOrigin;
