// The public help page (CC-52; CC-4 FR-SUP-12): open to visitors who are not logged in.
const { Router } = require('express');

const controller = require('../controllers/support-staff.controller');

const router = Router();

// GET /api/faqs - active questions and answers, and each clinic's contact details and hours.
router.get('/', controller.helpPage);

module.exports = router;
