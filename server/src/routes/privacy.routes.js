const { Router } = require('express');
const privacyController = require('../controllers/privacy.controller');

const router = Router();

// GET /api/privacy-notice/current - public: shown on the registration page (PRV-01).
router.get('/current', privacyController.current);

module.exports = router;
