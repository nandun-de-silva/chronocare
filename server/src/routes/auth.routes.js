const { Router } = require('express');
const validate = require('../middleware/validate');
const { registerSchema } = require('../schemas/register.schema');
const authController = require('../controllers/auth.controller');

const router = Router();

// POST /api/auth/register - public (CC-30 5.2). The rate limit is added with login (CC-33).
router.post('/register', validate(registerSchema), authController.register);

module.exports = router;
