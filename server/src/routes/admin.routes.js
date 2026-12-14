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
const doctorsController = require('../controllers/admin-doctors.controller');
const closureController = require('../controllers/account-closure.controller');
const {
  createDoctorSchema,
  updateDoctorSchema,
  setClinicsSchema: setDoctorClinicsSchema,
  setServicesSchema,
  setConsultationTypesSchema,
  cancelAppointmentSchema,
  reassignSchema,
} = require('../schemas/admin-doctors.schema');
const { addItemSchema, updateItemSchema } = require('../schemas/admin-lookups.schema');
const servicesController = require('../controllers/admin-services.controller');
const {
  createServiceSchema,
  updateServiceSchema,
  setServiceDoctorsSchema,
} = require('../schemas/admin-services.schema');
const clinicsController = require('../controllers/admin-clinics.controller');
const {
  createClinicSchema,
  updateClinicSchema,
  sessionSchema,
  createSessionSchema,
} = require('../schemas/admin-clinics.schema');

const { adminAccountLimiter, adminTargetLimiter } = require('../middleware/rateLimit');

const router = Router();

router.use(requireRole('ADMIN'));

// GET /api/admin/system-status - audit-write failures since start-up (CC-30 8).
router.get('/system-status', adminController.systemStatus);

// GET /api/admin/audit-log - read-only; there are no update or delete routes (CC-57, UC-07).
router.get('/audit-log', adminController.auditLog);

// User management (CC-40, UC-06, CC-75 11.1). The clinic list for the user form is
// GET /clinics?status=ACTIVE below (CC-55).
router.get('/users', adminController.listUsers);
router.post('/users', validate(createUserSchema), adminController.createUser);
router.get('/users/:id', adminController.getUser);
router.patch('/users/:id', validate(updateUserSchema), adminController.updateUser);
router.patch('/users/:id/role', validate(changeRoleSchema), adminController.changeRole);
router.post('/users/:id/deactivate', adminController.deactivate);
router.post('/users/:id/reactivate', adminController.reactivate);
router.put('/users/:id/clinics', validate(setClinicsSchema), adminController.setClinics);
router.post('/users/:id/unlock', adminAccountLimiter, adminTargetLimiter, adminController.unlock);
router.post(
  '/users/:id/resend-setup',
  adminAccountLimiter,
  adminTargetLimiter,
  adminController.resendSetup,
);

// Doctor management (CC-45, UC-39, CC-75 11.2). "options" comes before ":id".
router.get('/doctors/options', doctorsController.formOptions);
router.get('/doctors', doctorsController.listDoctors);
router.post('/doctors', validate(createDoctorSchema), doctorsController.createDoctor);
router.get('/doctors/:id', doctorsController.getDoctor);
router.patch('/doctors/:id', validate(updateDoctorSchema), doctorsController.updateDoctor);
router.put(
  '/doctors/:id/clinics',
  validate(setDoctorClinicsSchema),
  doctorsController.updateDoctor,
);
router.put('/doctors/:id/services', validate(setServicesSchema), doctorsController.updateDoctor);
router.put(
  '/doctors/:id/consultation-types',
  validate(setConsultationTypesSchema),
  doctorsController.updateDoctor,
);
router.post('/doctors/:id/deactivate', doctorsController.deactivateDoctor);
router.post('/doctors/:id/reactivate', doctorsController.reactivateDoctor);
router.get('/doctors/:id/affected-appointments', doctorsController.doctorAffected);
// The doctor's schedule (CC-55, UC-44).
router.get('/doctors/:id/sessions', clinicsController.listSessions);

// Affected appointments: reassign or cancel before a deactivation (CC-45, UC-40).
router.post(
  '/appointments/:id/cancel',
  validate(cancelAppointmentSchema),
  doctorsController.cancelAppointment,
);
router.get('/appointments/:id/reassign-options', doctorsController.reassignOptions);
router.post(
  '/appointments/:id/reassign',
  validate(reassignSchema),
  doctorsController.reassignAppointment,
);

// Healthcare services (CC-46, UC-41, CC-75 11.3). "options" comes before ":id".
router.get('/services/options', servicesController.formOptions);
router.get('/services', servicesController.listServices);
router.post('/services', validate(createServiceSchema), servicesController.createService);
router.get('/services/:id', servicesController.getService);
router.patch('/services/:id', validate(updateServiceSchema), servicesController.updateService);
router.put(
  '/services/:id/doctors',
  validate(setServiceDoctorsSchema),
  servicesController.setDoctors,
);
router.post('/services/:id/deactivate', servicesController.deactivateService);
router.post('/services/:id/reactivate', servicesController.reactivateService);
router.get('/services/:id/affected-appointments', servicesController.affectedAppointments);

// Clinics (CC-55, UC-42, CC-75 11.4).
router.get('/clinics', clinicsController.listClinics);
router.post('/clinics', validate(createClinicSchema), clinicsController.createClinic);
router.get('/clinics/:id', clinicsController.getClinic);
router.patch('/clinics/:id', validate(updateClinicSchema), clinicsController.updateClinic);
router.post('/clinics/:id/deactivate', clinicsController.deactivateClinic);
router.post('/clinics/:id/reactivate', clinicsController.reactivateClinic);
router.get('/clinics/:id/affected-appointments', clinicsController.clinicAffected);

// Doctor sessions (CC-55, UC-44, CC-75 6). A change that would remove booked slots is
// refused with BOOKED_SLOTS_AFFECTED until those appointments are handled (FR-ADM-19).
router.post('/sessions', validate(createSessionSchema), clinicsController.createSession);
router.patch('/sessions/:id', validate(sessionSchema), clinicsController.updateSession);
router.post('/sessions/:id/remove', clinicsController.removeSession);
router.get('/sessions/:id/affected-appointments', clinicsController.sessionAffected);

// Specialisations and consultation types (CC-45, UC-43, CC-75 11.5).
for (const kind of ['specialisations', 'consultation-types']) {
  router.get(`/${kind}`, doctorsController.listItems(kind));
  router.post(`/${kind}`, validate(addItemSchema), doctorsController.addItem(kind));
  router.patch(`/${kind}/:id`, validate(updateItemSchema), doctorsController.updateItem(kind));
}

// Account closure requests (CC-93, UC-49 step 5).
router.get('/closure-requests', closureController.listRequests);
router.post('/users/:id/close', closureController.close);

module.exports = router;
