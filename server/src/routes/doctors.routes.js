'use strict';

// Authenticated doctor dashboard routes (CC-49).
// This router is mounted on the protected router in routes/index.js.
const { Router } = require('express');
const controller = require('../controllers/doctor-dashboard.controller');
const { requireRole } = require('../middleware/auth');

const router = Router();

// Only authenticated users with the DOCTOR role may access these routes.
router.use(requireRole('DOCTOR'));

// GET /api/doctors/me/dashboard
// Optional filters: from=YYYY-MM-DD, to=YYYY-MM-DD, clinicId=1
router.get('/me/dashboard', controller.getDashboard);

// CC-106: one of the doctor's own appointments with the permitted patient details.
router.get('/me/appointments/:appointmentId', controller.getAppointment);

module.exports = router;
