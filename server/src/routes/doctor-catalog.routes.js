'use strict';

const { Router } = require('express');
const { createDoctorCatalogController } = require('../controllers/doctor-catalog.controller');

function createDoctorCatalogRouter({ service } = {}) {
  const router = Router();
  const controller = createDoctorCatalogController({ service });

  router.get('/', controller.listDoctors);
  router.get('/:doctorId/availability', controller.listAvailableSlots);
  router.get('/:doctorId', controller.getDoctor);

  return router;
}

module.exports = {
  createDoctorCatalogRouter,
};
