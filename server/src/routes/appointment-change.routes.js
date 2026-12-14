// Reschedule and cancel (CC-48, api.md 5.3 and 5.4). Mounted on the protected router, so
// requireAuth has already run. Reception (CC-54) uses these same routes.
const { Router } = require('express');

const controller = require('../controllers/appointment-change.controller');
const { completeAppointment } = require('../controllers/doctor-dashboard.controller');
const { requireRole } = require('../middleware/auth');

const router = Router();
// CC-54: reception reschedules and cancels for patients at its clinics (FR-REC-07, 08).
const canChange = requireRole('PATIENT', 'RECEPTIONIST');

router.patch('/appointments/:appointmentId/reschedule', canChange, controller.reschedule);
router.post('/appointments/:appointmentId/cancel', canChange, controller.cancel);

// CC-62: the treating doctor marks an appointment Completed (FR-DOC-04, api.md 5.5).
router.post('/appointments/:appointmentId/complete', requireRole('DOCTOR'), completeAppointment);

module.exports = router;
