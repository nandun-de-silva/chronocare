'use strict';

const { Router } = require('express');

const { createAvailabilityController } = require('../controllers/availability.controller');

function createAvailabilityRouter({
  authenticate,
  authorizeAvailabilityViewer,
  authorizeAvailabilityManager,
  resolveDoctorId,
  service,
  scheduleService,
}) {
  const requiredMiddleware = [
    ['authorizeAvailabilityViewer', authorizeAvailabilityViewer],
    ['authorizeAvailabilityManager', authorizeAvailabilityManager],
  ];

  for (const [name, handler] of requiredMiddleware) {
    if (typeof handler !== 'function') {
      throw new TypeError(`${name} middleware must be supplied.`);
    }
  }

  if (authenticate !== undefined && typeof authenticate !== 'function') {
    throw new TypeError('authenticate must be a function when supplied.');
  }

  if (typeof resolveDoctorId !== 'function') {
    throw new TypeError('resolveDoctorId must be supplied.');
  }

  const router = Router();

  const controller = createAvailabilityController({
    service,
    scheduleService,
    resolveDoctorId,
  });

  // Standalone routers can receive their own authentication middleware.
  // Production relies on CC-34's global requireAuth middleware.
  if (authenticate) {
    router.use(authenticate);
  }

  // Viewing availability.
  router.get('/doctors/me/sessions', authorizeAvailabilityViewer, controller.listSessions);

  router.get(
    '/doctors/me/schedule-templates',
    authorizeAvailabilityViewer,
    controller.listScheduleTemplates,
  );

  router.get(
    '/doctors/me/availability-blocks',
    authorizeAvailabilityViewer,
    controller.listAvailabilityBlocks,
  );

  router.get('/doctors/me/schedule', authorizeAvailabilityViewer, controller.getSchedule);

  // Managing availability.
  router.post('/doctors/me/sessions', authorizeAvailabilityManager, controller.createSession);

  router.patch('/doctors/me/sessions/:id', authorizeAvailabilityManager, controller.updateSession);

  router.post(
    '/doctors/me/schedule-templates',
    authorizeAvailabilityManager,
    controller.createScheduleTemplate,
  );

  router.post(
    '/doctors/me/availability-blocks',
    authorizeAvailabilityManager,
    controller.createAvailabilityBlock,
  );

  return router;
}

module.exports = { createAvailabilityRouter };
