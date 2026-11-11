
'use strict';

const { Router } = require('express');

const {
  createAvailabilityController,
} = require('../controllers/availability.controller');

function createAvailabilityRouter({
  authenticate,
  authorizeAvailabilityViewer,
  authorizeAvailabilityManager,
  resolveDoctorId,
  service,
}) {
  const requiredMiddleware = [
    ['authenticate', authenticate],
    ['authorizeAvailabilityViewer', authorizeAvailabilityViewer],
    ['authorizeAvailabilityManager', authorizeAvailabilityManager],
  ];

  for (const [name, handler] of requiredMiddleware) {
    if (typeof handler !== 'function') {
      throw new TypeError(`${name} middleware must be supplied.`);
    }
  }

  if (typeof resolveDoctorId !== 'function') {
    throw new TypeError('resolveDoctorId must be supplied.');
  }

  const router = Router();

  const controller = createAvailabilityController({
    service,
    resolveDoctorId,
  });

  // Authentication is required for every availability endpoint.
  router.use(authenticate);

  // Viewing availability.
  router.get(
    '/doctors/me/sessions',
    authorizeAvailabilityViewer,
    controller.listSessions
  );

  router.get(
    '/doctors/me/schedule-templates',
    authorizeAvailabilityViewer,
    controller.listScheduleTemplates
  );

  router.get(
    '/doctors/me/availability-blocks',
    authorizeAvailabilityViewer,
    controller.listAvailabilityBlocks
  );

  // Managing availability.
  router.post(
    '/doctors/me/sessions',
    authorizeAvailabilityManager,
    controller.createSession
  );

  router.post(
    '/doctors/me/schedule-templates',
    authorizeAvailabilityManager,
    controller.createScheduleTemplate
  );

  router.post(
    '/doctors/me/availability-blocks',
    authorizeAvailabilityManager,
    controller.createAvailabilityBlock
  );

  return router;
}

module.exports = { createAvailabilityRouter };
