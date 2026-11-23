// Authentication routes for a logged-in user. Mounted on the protected router,
// so requireAuth has already run and req.user is set.
const { Router } = require('express');
const { changePasswordLimiter } = require('../middleware/rateLimit');
const validateBody = require('../middleware/validate');
const { changePasswordSchema } = require('../schemas/change-password.schema');
const authController = require('../controllers/auth.controller');
const { resendVerificationLimiter } = require('../middleware/rateLimit');

const router = Router();

router.get('/me', authController.me); // GET /api/auth/me (CC-75 3.6)
router.post('/logout', authController.logout); // POST /api/auth/logout (CC-30 4.5)
// POST /api/auth/change-password - needs the current password (CC-95, CC-30 4.6).
router.post(
  '/change-password',
  changePasswordLimiter,
  validateBody(changePasswordSchema),
  authController.changePassword,
);
// POST /api/auth/resend-verification - a logged-in, unverified user asks for a new link (CC-38)
router.post('/resend-verification', resendVerificationLimiter, authController.resendVerification);

module.exports = router;
