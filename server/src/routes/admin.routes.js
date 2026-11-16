// Administrator routes. Every route here is for ADMIN only (CC-30 5.3).
const { Router } = require('express');
const { requireRole } = require('../middleware/auth');
const validate = require('../middleware/validate');
const adminController = require('../controllers/admin.controller');
const {
  createUserSchema,
  updateUserSchema,
  changeRoleSchema,
  setClinicsSchema,
} = require('../schemas/admin-users.schema');

const router = Router();

router.use(requireRole('ADMIN'));

// GET /api/admin/system-status - audit-write failures since start-up (CC-30 8).
router.get('/system-status', adminController.systemStatus);

// User management (CC-40, UC-06, CC-75 11.1).
router.get('/clinics', adminController.listClinics);
router.get('/users', adminController.listUsers);
router.post('/users', validate(createUserSchema), adminController.createUser);
router.get('/users/:id', adminController.getUser);
router.patch('/users/:id', validate(updateUserSchema), adminController.updateUser);
router.patch('/users/:id/role', validate(changeRoleSchema), adminController.changeRole);
router.post('/users/:id/deactivate', adminController.deactivate);
router.post('/users/:id/reactivate', adminController.reactivate);
router.put('/users/:id/clinics', validate(setClinicsSchema), adminController.setClinics);
router.post('/users/:id/unlock', adminController.unlock);
router.post('/users/:id/resend-setup', adminController.resendSetup);

module.exports = router;
