'use strict';

// CC-106: consultation notes (/api/appointments/:appointmentId/consultation-notes,
// API design 7.4). Only the treating doctor in this ticket: every other role is refused
// with 403 and an ACCESS_DENIED audit row (requireRole). Receptionists never get notes.
const { Router } = require('express');
const controller = require('../controllers/consultation-note.controller');
const { requireRole } = require('../middleware/auth');

const router = Router();
const doctorOnly = requireRole('DOCTOR');

router.get('/appointments/:appointmentId/consultation-notes', doctorOnly, controller.getNote);
router.post('/appointments/:appointmentId/consultation-notes', doctorOnly, controller.createNote);

module.exports = router;
