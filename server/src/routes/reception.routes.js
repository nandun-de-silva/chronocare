// Reception (CC-54, api.md 8). Mounted on the protected router at /reception, so
// requireAuth has already run. Receptionists only: administrators and every other role get
// 403 (FR-REC-14 keeps reception and administration apart). Reschedule and cancel use the
// general /api/appointments routes (CC-48), not duplicates here.
const { Router } = require('express');

const controller = require('../controllers/reception.controller');
const { requireRole } = require('../middleware/auth');

const router = Router();

router.use(requireRole('RECEPTIONIST'));

router.get('/day', controller.day); // FR-REC-01, 02
router.get('/schedules', controller.schedules); // FR-REC-11, view only
router.get('/patients', controller.searchPatients); // FR-REC-03
router.post('/patients/walk-in', controller.registerWalkIn); // FR-REC-06
router.get('/doctors', controller.doctors); // for the booking form
router.post('/appointments', controller.book); // FR-REC-04, 05
router.get('/appointments/:appointmentId', controller.getAppointment);
router.post('/appointments/:appointmentId/arrival', controller.markArrived); // FR-REC-09
router.delete('/appointments/:appointmentId/arrival', controller.undoArrival); // FR-REC-09
router.post('/appointments/:appointmentId/complete', controller.complete); // FR-REC-10

module.exports = router;
