'use strict';

const { Router } = require('express');
const controller = require('../controllers/doctor-dashboard.controller');
const { requireRole } = require('../middleware/auth');

const router = Router();

router.use(requireRole('DOCTOR'));

router.get('/me/dashboard', controller.getDashboard);

// CC-106: one of the doctor's own appointments with the permitted patient details.
router.get('/me/appointments/:appointmentId', controller.getAppointment);

module.exports = router;
