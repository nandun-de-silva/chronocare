// Authentication routes for a logged-in user. Mounted on the protected router,
// so requireAuth has already run and req.user is set.
const { Router } = require('express');
const authController = require('../controllers/auth.controller');

const router = Router();

router.get('/me', authController.me); // GET /api/auth/me (CC-75 3.6)
router.post('/logout', authController.logout); // POST /api/auth/logout (CC-30 4.5)

module.exports = router;
