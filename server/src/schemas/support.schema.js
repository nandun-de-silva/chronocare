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

// CC-52: a reply, a status change and the staff list filters.
const replySchema = z
  .object({
    message: z
      .string({ message: 'Write your reply.' })
      .trim()
      .min(1, 'Write your reply.')
      .max(DESCRIPTION_MAX, `Use ${DESCRIPTION_MAX} characters or fewer.`),
  })
  .strict();

const STATUSES = ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'];

const statusSchema = z
  .object({ status: z.enum(STATUSES, { message: 'Choose a status.' }) })
  .strict();

const staffListQuery = z
  .object({
    status: z.enum(STATUSES).optional(),
    type: z.enum(SUPPORT_TYPES).optional(),
    escalated: z
      .enum(['true', 'false'])
      .optional()
      .transform((v) => v === 'true'),
    // Default set in the transform: Zod 4 returns a .default() value unparsed (CC-90).
    page: z
      .string()
      .regex(/^[1-9]\d{0,5}$/)
      .optional()
      .transform((v) => (v === undefined ? 1 : Number(v))),
  })
  .strict();

module.exports = {
  SUPPORT_TYPES,
  DESCRIPTION_MAX,
  createSupportRequestSchema,
  requestIdParam,
  replySchema,
  statusSchema,
  staffListQuery,
};
