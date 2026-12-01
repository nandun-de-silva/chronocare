'use strict';

// A new consultation note (CC-106; CC-3 FR-DOC-05, CC-9 SEC-IN-01).
// .strict() refuses extra fields, so a client cannot set the doctor or the appointment.
// The lengths are a design choice: the columns are TEXT, and CC-3 gives no limit.
const { z } = require('zod');

const NOTES_MAX = 5000;
const FIELD_MAX = 2000;

const optionalText = (label) =>
  z
    .string({ error: `${label} must be text.` })
    .trim()
    .max(FIELD_MAX, `Use ${FIELD_MAX} characters or fewer.`)
    .optional();

const createConsultationNoteSchema = z
  .object({
    notes: z
      .string({ error: 'Enter the consultation notes.' })
      .trim()
      .min(1, 'Enter the consultation notes.')
      .max(NOTES_MAX, `Use ${NOTES_MAX} characters or fewer.`),
    diagnosis: optionalText('Diagnosis'),
    treatment: optionalText('Treatment'),
  })
  .strict();

module.exports = { createConsultationNoteSchema, NOTES_MAX, FIELD_MAX };
