// Every API route is listed here, on one of two routers (CC-30 5.2, SEC-AC-01):
//   publicRouter    - the short list of routes anyone may call (no login)
//   protectedRouter - everything else. app.js mounts it behind requireAuth, so every
//                     route on it needs a valid session, even if its own file forgets.
// The route safety test (tests/route-safety.test.js) reads these tables.
// To add a feature, add its router to PROTECTED, for example
//   ['/availability', require('./availability.routes')],   (CC-35)
// and give its routes requireRole(...). Add to PUBLIC only after a team decision.
const { Router } = require('express');

const PUBLIC = [
  ['/health', require('./health.routes')],
  ['/privacy-notice', require('./privacy.routes')],
  ['/auth', require('./auth.routes')],
];

const PROTECTED = [
  ['/auth', require('./session.routes')],
  ['/admin', require('./admin.routes')],
];

// The only public routes allowed. The safety test fails if the public routers have any other.
const PUBLIC_ROUTES = [
  'GET /health',
  'GET /privacy-notice/current',
  'POST /auth/register',
  'POST /auth/login',
];

function build(mounts) {
  const router = Router();
  for (const [path, sub] of mounts) router.use(path, sub);
  return router;
}

module.exports = {
  publicRouter: build(PUBLIC),
  protectedRouter: build(PROTECTED),
  PUBLIC,
  PROTECTED,
  PUBLIC_ROUTES,
};
