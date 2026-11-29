// Patient support requests (CC-44, UC-23). Mounted on the protected router, so every
// route needs a login. Staff routes are added in Sprint 4 (CC-52).
const { Router } = require('express');

const controller = require('../controllers/support.controller');
const { requireRole } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { createSupportRequestSchema } = require('../schemas/support.schema');

const router = Router();
const requirePatient = requireRole('PATIENT');

router.get('/appointment-options', requirePatient, controller.listAppointmentOptions);
router.post(
  '/requests',
  requirePatient,
  validate(createSupportRequestSchema),
  controller.createRequest,
);
router.get('/requests', requirePatient, controller.listRequests);
router.get('/requests/:requestId', requirePatient, controller.getRequest);

module.exports = router;
