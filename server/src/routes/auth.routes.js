const { Router } = require('express');
const validate = require('../middleware/validate');
const { registerLimiter } = require('../middleware/rateLimit');
const { registerSchema } = require('../schemas/register.schema');
const authController = require('../controllers/auth.controller');

const router = Router();

// POST /api/auth/register - public (CC-30 5.2), at most 5 per hour per IP (SEC-PW-06).
// The limiter runs first, so a flood is refused before any validation or hashing.
router.post('/register', registerLimiter, validate(registerSchema), authController.register);

module.exports = router;
