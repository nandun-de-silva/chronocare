// Rules for a new support request (CC-44, UC-23; CC-4 FR-SUP-01, 03, 09; CC-9 SEC-IN-01).
// .strict() refuses extra fields, so a client cannot set the status or the reference.
const { z } = require('zod');

const SUPPORT_TYPES = ['INQUIRY', 'COMPLAINT', 'FEEDBACK', 'APPOINTMENT_REQUEST'];

// CC-4 asks for a maximum length without a number: 2000 is a design choice.
const DESCRIPTION_MAX = 2000;

const optionalId = z.number().int().positive().max(999999999).nullable().optional();

const createSupportRequestSchema = z
  .object({
    type: z.enum(SUPPORT_TYPES, { message: 'Choose a request type.' }),
    subject: z
      .string({ message: 'Enter a subject.' })
      .trim()
      .min(1, 'Enter a subject.')
      .max(200, 'Use 200 characters or fewer.'),
    description: z
      .string({ message: 'Enter your message.' })
      .trim()
      .min(1, 'Enter your message.')
      .max(DESCRIPTION_MAX, `Use ${DESCRIPTION_MAX} characters or fewer.`),
    clinicId: optionalId,
    appointmentId: optionalId,
  })
  .strict();

const requestIdParam = z
  .string()
  .regex(/^[1-9]\d{0,8}$/)
  .transform(Number);

module.exports = { SUPPORT_TYPES, DESCRIPTION_MAX, createSupportRequestSchema, requestIdParam };
