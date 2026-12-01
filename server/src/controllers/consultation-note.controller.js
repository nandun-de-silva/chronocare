'use strict';

// HTTP controller for consultation notes (CC-106; CC-3 FR-DOC-05).
// The doctor ID always comes from the session, never from the request (API design 7.4).
const { httpError } = require('../lib/http-error');
const { consultationNoteService } = require('../services/consultation-note.service');
const { createConsultationNoteSchema } = require('../schemas/consultation-note.schema');

const handle = (fn) => async (req, res, next) => {
  try {
    await fn(req, res);
  } catch (err) {
    next(err);
  }
};

const getNote = handle(async (req, res) => {
  const note = await consultationNoteService.getNote({
    doctorId: req.user?.doctorId,
    appointmentId: req.params.appointmentId,
    actor: req.user,
    ip: req.ip,
  });
  res.json({ success: true, data: note });
});

const createNote = handle(async (req, res) => {
  const parsed = createConsultationNoteSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    throw httpError(400, 'VALIDATION_ERROR', 'Check the note.', parsed.error.flatten().fieldErrors);
  }

  const note = await consultationNoteService.createNote({
    doctorId: req.user?.doctorId,
    appointmentId: req.params.appointmentId,
    actor: req.user,
    ip: req.ip,
    data: parsed.data,
  });
  res.status(201).json({ success: true, data: note });
});

module.exports = { getNote, createNote };
