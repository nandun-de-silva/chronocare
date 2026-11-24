// The logged-in user's own account (CC-93, UC-49). Mounted on the protected router.
const { Router } = require('express');

const controller = require('../controllers/account-closure.controller');
const { requireRole } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { closureRequestSchema } = require('../schemas/account-closure.schema');

const router = Router();
const requirePatient = requireRole('PATIENT');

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
