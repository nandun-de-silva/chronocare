// The logged-in user's own account (CC-50 profile, CC-93 closure). Mounted on the protected router.
const { Router } = require('express');

const controller = require('../controllers/account-closure.controller');
const { requireRole } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { closureRequestSchema } = require('../schemas/account-closure.schema');
const profileController = require('../controllers/profile.controller');
const { updateProfileSchema } = require('../schemas/profile.schema');

const router = Router();
const requirePatient = requireRole('PATIENT');

// GET /api/users/me - the patient's own profile (CC-50, FR-PPROF-02).
router.get('/me', requirePatient, profileController.get);
// PATCH /api/users/me - name, contact details, preferences and notification settings.
// Email, NIC and passport are refused by the schema (FR-PPROF-07).
router.patch('/me', requirePatient, validate(updateProfileSchema), profileController.update);

// GET /api/users/me/close-account - has a closure request already been sent?
router.get('/me/close-account', requirePatient, controller.status);
// POST /api/users/me/close-account - the patient asks for the account to be closed.
router.post(
  '/me/close-account',
  requirePatient,
  validate(closureRequestSchema),
  controller.request,
);

module.exports = router;
