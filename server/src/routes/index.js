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

// CC-41: Public doctor profiles and availability lookup.
const doctorCatalogRouter = createDoctorCatalogRouter();

// CC-42: Public doctor search and filter dropdowns.
const searchRouter = require('./search.routes');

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
  ['', searchRouter],
  ['/doctors', doctorCatalogRouter],
  ['/faqs', require('./faq.routes')], // CC-52 help page
];

const PROTECTED = [
  ['/auth', require('./session.routes')],
  ['/admin', require('./admin.routes')],
  ['/support', require('./support.routes')], // CC-44
  ['', bookingRouter],
  ['', availabilityRouter],
];

// CC-93: the logged-in user's own account (/api/users/me/...).
PROTECTED.push(['/users', require('./users.routes')]);

// CC-51: the logged-in patient's dashboard and appointments (/api/patients/me/...).
PROTECTED.push(['/patients', require('./patients.routes')]);
// CC-56: administrator reports (/api/admin/reports/...). Totals and trends only (PRV-05).
PROTECTED.push(['/admin/reports', require('./admin-reports.routes')]);

// CC-49: the authenticated doctor's dashboard (/api/doctors/me/...).
PROTECTED.push(['/doctors', require('./doctors.routes')]);

// CC-53: the logged-in user's in-app notifications (/api/notifications/...). Every role.
PROTECTED.push(['/notifications', require('./notifications.routes')]);

// CC-54: reception (/api/reception/...). Receptionists only.
PROTECTED.push(['/reception', require('./reception.routes')]);

// The only public routes allowed.
const PUBLIC_ROUTES = [
  'GET /health',
  'GET /privacy-notice/current',
  'POST /auth/register',
  'POST /auth/login',
  'POST /auth/mfa/verify', // CC-91: guarded by the cc_mfa challenge
  'POST /auth/verify-email', // CC-38
  'POST /auth/forgot-password', // CC-39
  'POST /auth/reset-password', // CC-39
  'POST /auth/setup-account/details', // CC-40
  'POST /auth/setup-account', // CC-40
  'GET /doctors',
  'GET /doctors/:doctorId',
  'GET /doctors/:doctorId/availability',
  'GET /services',
  'GET /specialisations',
  'GET /clinics',
  'GET /consultation-types',
  'GET /faqs', // CC-52 help page (FR-SUP-12)
];

function build(mounts) {
  const router = Router();

  for (const [path, sub] of mounts) {
    router.use(path || '/', sub);
  }

  return router;
}

// CC-48: reschedule and cancel (/api/appointments/:appointmentId/reschedule and /cancel).
PROTECTED.push(['', require('./appointment-change.routes')]);

// CC-106: the treating doctor's consultation notes (/api/appointments/:id/consultation-notes).
PROTECTED.push(['', require('./consultation-notes.routes')]);

module.exports = {
  publicRouter: build(PUBLIC),
  protectedRouter: build(PROTECTED),
  PUBLIC,
  PROTECTED,
  PUBLIC_ROUTES,
};
