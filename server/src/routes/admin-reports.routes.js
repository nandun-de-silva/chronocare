// Administrator reports (CC-56, UC-45; CC-6 FR-RPT-01 to 10; CC-75 12.1).
// Mounted on the protected router at /admin/reports, so requireAuth has already run.
// ADMIN only, checked here on every request (FR-RBAC-09).
const { Router } = require('express');

const controller = require('../controllers/admin-reports.controller');
const { requireRole } = require('../middleware/auth');

const router = Router();

router.use(requireRole('ADMIN'));

// GET /api/admin/reports - the report types (FR-RPT-01).
router.get('/', controller.listReports);
// GET /api/admin/reports/:type?from=&to=&clinicId=&groupBy=day|week|month
// :type is appointments, cancellations, clinics, services or users.
router.get('/:type', controller.generate);

module.exports = router;
