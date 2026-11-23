// Public authentication routes (no login needed). The routes for a logged-in user
// (me, logout) are in session.routes.js, on the protected router (CC-34).
const { Router } = require('express');
const validate = require('../middleware/validate');
const {
  registerLimiter,
  loginLimiter,
  mfaLimiter,
  verifyEmailLimiter,
  forgotPasswordLimiter,
  resetPasswordLimiter,
  setupAccountLimiter,
} = require('../middleware/rateLimit');
const { forgotPasswordSchema, resetPasswordSchema } = require('../schemas/password-reset.schema');
const { registerSchema } = require('../schemas/register.schema');
const { loginSchema } = require('../schemas/login.schema');
const { verifyEmailSchema } = require('../schemas/verify-email.schema');
const authController = require('../controllers/auth.controller');
const mfaController = require('../controllers/mfa.controller');
const requireMfaChallenge = require('../middleware/requireMfaChallenge');
const { mfaVerifySchema } = require('../schemas/mfa.schema');

const router = Router();

// Limiters run first, so a flood is refused before any validation or hashing.
// The CSRF check (checkOrigin) already runs for every POST in app.js.

// POST /api/auth/register - public (CC-30 5.2), at most 5 per hour per IP (SEC-PW-06).
router.post('/register', registerLimiter, validate(registerSchema), authController.register);

// POST /api/auth/login - public, at most 10 per 15 minutes per IP (SEC-PW-06).
router.post('/login', loginLimiter, validate(loginSchema), authController.login);

// POST /api/auth/mfa/verify - second login step. Needs the cc_mfa challenge (CC-91).
router.post(
  '/mfa/verify',
  mfaLimiter,
  validate(mfaVerifySchema),
  requireMfaChallenge,
  mfaController.verify,
);

// POST /api/auth/verify-email - public: the token in the body is the proof (CC-38, CC-30 4.3).
// The token is never accepted in the URL, so it does not end up in request logs.
router.post(
  '/verify-email',
  verifyEmailLimiter,
  validate(verifyEmailSchema),
  authController.verifyEmail,
);

// POST /api/auth/forgot-password - public, always the same 202 answer (CC-39, CC-30 4.6).
router.post(
  '/forgot-password',
  forgotPasswordLimiter,
  validate(forgotPasswordSchema),
  authController.forgotPassword,
);

// POST /api/auth/reset-password - public: the emailed token in the body is the proof (CC-39).
router.post(
  '/reset-password',
  resetPasswordLimiter,
  validate(resetPasswordSchema),
  authController.resetPassword,
);

// POST /api/auth/setup-account/details and /setup-account - public: the emailed setup link
// is the proof (CC-40, UC-48, CC-30 4.7). Same body rules as the reset link.
router.post(
  '/setup-account/details',
  setupAccountLimiter,
  validate(verifyEmailSchema), // { token } only
  authController.setupAccountDetails,
);
router.post(
  '/setup-account',
  setupAccountLimiter,
  validate(resetPasswordSchema), // { token, password }
  authController.setupAccount,
);

module.exports = router;
