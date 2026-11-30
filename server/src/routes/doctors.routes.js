'use strict';

const { Router } = require('express');
const controller = require('../controllers/doctor-dashboard.controller');
const { requireRole } = require('../middleware/auth');

const router = Router();

router.use(requireRole('DOCTOR'));

router.get('/me/dashboard', controller.getDashboard);

// Allow a doctor to complete an appointment belonging to them.
router.post('/me/appointments/:appointmentId/complete', controller.completeAppointment);

module.exports = router;
