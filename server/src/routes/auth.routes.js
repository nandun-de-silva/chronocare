// Public authentication routes (no login needed). The routes for a logged-in user
// (me, logout) are in session.routes.js, on the protected router (CC-34).
const { Router } = require('express');
const validate = require('../middleware/validate');
const { registerLimiter, loginLimiter } = require('../middleware/rateLimit');
const { registerSchema } = require('../schemas/register.schema');
const { loginSchema } = require('../schemas/login.schema');
const authController = require('../controllers/auth.controller');

const router = Router();

// Limiters run first, so a flood is refused before any validation or hashing.
// The CSRF check (checkOrigin) already runs for every POST in app.js.

// POST /api/auth/register - public (CC-30 5.2), at most 5 per hour per IP (SEC-PW-06).
router.post('/register', registerLimiter, validate(registerSchema), authController.register);

// POST /api/auth/login - public, at most 10 per 15 minutes per IP (SEC-PW-06).
router.post('/login', loginLimiter, validate(loginSchema), authController.login);

module.exports = router;
