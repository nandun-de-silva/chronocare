'use strict';

const { Router } = require('express');

const { createBookingController } = require('../controllers/booking.controller');

function createBookingRouter({ authenticate, authorizePatient, service } = {}) {
  if (typeof authorizePatient !== 'function') {
    throw new TypeError('authorizePatient middleware must be supplied.');
  }

  if (authenticate !== undefined && typeof authenticate !== 'function') {
    throw new TypeError('authenticate must be a function when supplied.');
  }

  const router = Router();

  const controller = createBookingController({ service });

  // Standalone routers can receive their own authentication middleware.
  // Production relies on CC-34's global requireAuth middleware.
  if (authenticate) {
    router.use(authenticate);
  }

  // Create a ten-minute pending booking hold.
  router.post('/appointments', authorizePatient, controller.createBooking);

  // Confirm a pending booking before its hold expires.
  router.post('/appointments/:appointmentId/confirm', authorizePatient, controller.confirmBooking);

  return router;
}

module.exports = { createBookingRouter };
