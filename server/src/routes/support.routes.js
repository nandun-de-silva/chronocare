// Support requests (CC-44, UC-23; CC-52, UC-24, UC-25). Mounted on the protected router,
// so every route needs a login. Each route has its own role check.
const { Router } = require('express');

const controller = require('../controllers/support.controller');
const staffController = require('../controllers/support-staff.controller');
const { requireRole } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { createSupportRequestSchema } = require('../schemas/support.schema');

const router = Router();
const requirePatient = requireRole('PATIENT');
const requireStaff = requireRole('RECEPTIONIST', 'ADMIN');
const requireAnyone = requireRole('PATIENT', 'RECEPTIONIST', 'ADMIN');

router.get('/appointment-options', requirePatient, controller.listAppointmentOptions);
router.post(
  '/requests',
  requirePatient,
  validate(createSupportRequestSchema),
  controller.createRequest,
);
router.get('/requests', requirePatient, controller.listRequests);
router.get('/requests/:requestId', requirePatient, controller.getRequest);

// CC-52: staff list and details (receptionists: their clinics; administrators: all).
router.get('/staff/requests', requireStaff, staffController.list);
router.get('/staff/requests/:requestId', requireStaff, staffController.get);
// Replies from the patient or staff while the request is not Closed (FR-SUP-07, 08).
router.post('/requests/:requestId/replies', requireAnyone, staffController.reply);
router.patch('/requests/:requestId/status', requireStaff, staffController.changeStatus);
router.post('/requests/:requestId/reopen', requirePatient, staffController.reopen);
router.post('/requests/:requestId/escalate', requireRole('RECEPTIONIST'), staffController.escalate);

module.exports = router;
