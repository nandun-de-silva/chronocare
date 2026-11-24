'use strict';

const { Router } = require('express');
const { createDoctorCatalogController } = require('../controllers/doctor-catalog.controller');

function createDoctorCatalogRouter({ service } = {}) {
  const router = Router();
  const controller = createDoctorCatalogController({ service });

  // CC-41: Individual doctor profiles and availability.
  // The doctor listing (GET /doctors) is handled by the CC-42 search router.
  router.get('/:doctorId/availability', controller.listAvailableSlots);
  router.get('/:doctorId', controller.getDoctor);

  return router;
}

module.exports = {
  createDoctorCatalogRouter,
};
