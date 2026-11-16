'use strict';

// Every API route is listed here, on one of two routers:
// publicRouter: routes accessible without login.
// protectedRouter: routes requiring CC-34 authentication.
//
// app.js applies requireAuth globally to protectedRouter.

const { Router } = require('express');
const { requireRole } = require('../middleware/auth');

const { createAvailabilityRouter } = require('./availability.routes');

const requireDoctor = requireRole('DOCTOR');

// Production CC-35 integration.
// The doctor ID is resolved exclusively from the authenticated user.
const availabilityRouter = createAvailabilityRouter({
  authorizeAvailabilityViewer: requireDoctor,
  authorizeAvailabilityManager: requireDoctor,
  resolveDoctorId: (req) => req.user?.doctorId ?? null,
});

const PUBLIC = [
  ['/health', require('./health.routes')],
  ['/privacy-notice', require('./privacy.routes')],
  ['/auth', require('./auth.routes')],
  ['', require('./search.routes')], // CC-42: search and the drop-down lists
];

const PROTECTED = [
  ['/auth', require('./session.routes')],
  ['/admin', require('./admin.routes')],
  ['', availabilityRouter],
];

// The only public routes allowed.
const PUBLIC_ROUTES = [
  'GET /health',
  'GET /privacy-notice/current',
  'POST /auth/register',
  'POST /auth/login',
  'POST /auth/verify-email', // CC-38: the emailed token is the proof, so no login is needed
  'POST /auth/forgot-password', // CC-39: the user cannot log in, that is the point
  'POST /auth/reset-password', // CC-39: the emailed token is the proof
  'POST /auth/setup-account/details', // CC-40: the emailed setup link is the proof
  'POST /auth/setup-account', // CC-40: new staff have no password yet
  'GET /doctors', // CC-42: search is public (AS-04, CC-16 D-06)
  'GET /services', // CC-42
  'GET /specialisations', // CC-42: drop-down lists, also used by the registration page
  'GET /clinics', // CC-42
  'GET /consultation-types', // CC-42
];

function build(mounts) {
  const router = Router();

  for (const [path, sub] of mounts) {
    router.use(path || '/', sub);
  }

  return router;
}

module.exports = {
  publicRouter: build(PUBLIC),
  protectedRouter: build(PROTECTED),
  PUBLIC,
  PROTECTED,
  PUBLIC_ROUTES,
};
