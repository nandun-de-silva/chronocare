// The logged-in patient's dashboard and own appointments (CC-51, UC-11, UC-19).
// Mounted on the protected router, so requireAuth has already run.
const { Router } = require('express');

const controller = require('../controllers/patient-dashboard.controller');
const { requireRole } = require('../middleware/auth');

const router = Router();

router.use(requireRole('PATIENT'));

// GET /api/patients/me/dashboard - upcoming and previous appointments, notifications, services.
router.get('/me/dashboard', controller.getDashboard);
// GET /api/patients/me/appointments?when=upcoming|previous&page=1 - the full lists.
router.get('/me/appointments', controller.listAppointments);
// GET /api/patients/me/appointments/:appointmentId - one appointment's details (own only).
router.get('/me/appointments/:appointmentId', controller.getAppointment);

module.exports = router;
