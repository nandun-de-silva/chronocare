// Body and path rules for reschedule and cancel (CC-48, api.md 5.3 and 5.4).
const { z } = require('zod');

const id = z.union([
  z.number().int().positive(),
  z
    .string()
    .regex(/^[1-9]\d{0,9}$/)
    .transform(Number),
]);

const rescheduleBody = z
  .object({
    newTimeSlotId: id,
    reason: z.string().trim().max(500, 'Use 500 characters or fewer.').optional(),
  })
  .strict();

// The reason is optional for a patient, chosen from a short list (FR-RSC-04, UC-14 wireframe).
// Staff must give one (FR-REC-08): the service checks that, because it knows the role.
const cancelBody = z
  .object({
    reason: z.string().trim().max(500, 'Use 500 characters or fewer.').optional(),
  })
  .strict();

const appointmentIdParam = z
  .string()
  .regex(/^[1-9]\d{0,9}$/)
  .transform(Number);

module.exports = { rescheduleBody, cancelBody, appointmentIdParam };
