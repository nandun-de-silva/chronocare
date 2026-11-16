'use strict';

// Every API route is listed here, on one of two routers:
// publicRouter: routes accessible without login.
// protectedRouter: routes requiring CC-34 authentication.
//
// app.js applies requireAuth globally to protectedRouter.

const { Router } = require('express');
const { requireRole } = require('../middleware/auth');

const { createAvailabilityRouter } = require('./availability.routes');
const { createBookingRouter } = require('./booking.routes');
const { createDoctorCatalogRouter } = require('./doctor-catalog.routes');

const requireDoctor = requireRole('DOCTOR');
const requirePatient = requireRole('PATIENT');

// Public patient-facing doctor directory and availability lookup.
// These routes are read-only. Booking still requires authentication.
const doctorCatalogRouter = createDoctorCatalogRouter();

// The doctor ID is resolved exclusively from the authenticated user.
const availabilityRouter = createAvailabilityRouter({
  authorizeAvailabilityViewer: requireDoctor,
  authorizeAvailabilityManager: requireDoctor,
  resolveDoctorId: (req) => req.user?.doctorId ?? null,
});

// Patient identity is resolved by the controller from req.user.patientId.
const bookingRouter = createBookingRouter({
  authorizePatient: requirePatient,
});

const PUBLIC = [
  ['/health', require('./health.routes')],
  ['/privacy-notice', require('./privacy.routes')],
  ['/auth', require('./auth.routes')],
  ['/doctors', doctorCatalogRouter],
];

const PROTECTED = [
  ['/auth', require('./session.routes')],
  ['/admin', require('./admin.routes')],
  ['', bookingRouter],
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
  'GET /doctors',
  'GET /doctors/:doctorId',
  'GET /doctors/:doctorId/availability',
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
