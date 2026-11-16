// Public search and the drop-down lists (CC-42, UC-08). Nobody needs to log in
// (AS-04, CC-16 D-06). Every route here is also listed in PUBLIC_ROUTES.
const { Router } = require('express');
const controller = require('../controllers/search.controller');

const router = Router();

router.get('/doctors', controller.searchDoctors);
router.get('/services', controller.searchServices);
router.get('/specialisations', controller.listSpecialisations);
router.get('/clinics', controller.listClinics);
router.get('/consultation-types', controller.listConsultationTypes);

module.exports = router;
