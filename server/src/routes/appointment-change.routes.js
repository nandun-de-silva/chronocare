// Reschedule and cancel (CC-48, api.md 5.3 and 5.4). Mounted on the protected router, so
// requireAuth has already run. Reception (CC-54) will use these same routes.
const { Router } = require('express');

const controller = require('../controllers/appointment-change.controller');
const { requireRole } = require('../middleware/auth');

const router = Router();
const canChange = requireRole('PATIENT');

router.patch('/appointments/:appointmentId/reschedule', canChange, controller.reschedule);
router.post('/appointments/:appointmentId/cancel', canChange, controller.cancel);

module.exports = router;
