// Query and path rules for the patient's own appointments (CC-51).
const { z } = require('zod');

const appointmentListQuery = z
  .object({
    when: z.enum(['upcoming', 'previous']).default('upcoming'),
    // The default is set in the transform, not with .default(): Zod 4 (CC-90) returns a
    // .default() value as it is, so the page would come back as the text "1".
    page: z
      .string()
      .regex(/^[1-9]\d{0,5}$/)
      .optional()
      .transform((v) => (v === undefined ? 1 : Number(v))),
  })
  .strict();

const appointmentIdParam = z
  .string()
  .regex(/^[1-9]\d{0,8}$/)
  .transform(Number);

module.exports = { appointmentListQuery, appointmentIdParam };
