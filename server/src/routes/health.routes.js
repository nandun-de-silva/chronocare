// Routes only connect a URL and method to a controller function.
// Later, role checks are added here, for example requireRole('Administrator') (CC-34).
const { Router } = require('express');
const healthController = require('../controllers/health.controller');

const router = Router();

// GET /api/health - public; used by CI and the setup guide to check the API is up.
router.get('/', healthController.getHealth);

module.exports = router;
