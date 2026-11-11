// Administrator routes. Every route here is for ADMIN only (CC-30 5.3).
const { Router } = require('express');
const { requireRole } = require('../middleware/auth');
const adminController = require('../controllers/admin.controller');

const router = Router();

router.use(requireRole('ADMIN'));

// GET /api/admin/system-status - audit-write failures since start-up (CC-30 8).
router.get('/system-status', adminController.systemStatus);

module.exports = router;
