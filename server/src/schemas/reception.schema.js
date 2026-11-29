// Rules for the reception routes (CC-54). .strict() refuses extra fields everywhere, so a
// clinic or a role can never be smuggled in through a request.
const { z } = require('zod');

const digitsOnly = (v) => (typeof v === 'string' ? v.replace(/[\s-]/g, '') : v);
const cleanId = (v) => (typeof v === 'string' ? v.replace(/\s/g, '').toUpperCase() : v);
const idString = z
  .string()
  .regex(/^[1-9]\d{0,9}$/)
  .transform(Number);
const dateString = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD.')
  .refine((value) => {
    const [year, month, day] = value.split('-').map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    return (
      date.getUTCFullYear() === year &&
      date.getUTCMonth() === month - 1 &&
      date.getUTCDate() === day
    );
  }, 'Enter a valid calendar date.');
const positive = z.number().int().positive().max(999999999);

const dayQuery = z
  .object({
    date: dateString.optional(),
    clinicId: idString.optional(),
    doctorId: idString.optional(),
    status: z.enum(['Confirmed', 'Rescheduled', 'Cancelled', 'Completed']).optional(),
  })
  .strict();

const scheduleQuery = z.object({ date: dateString.optional() }).strict();

const searchQuery = z
  .object({
    q: z.string().trim().min(2, 'Type at least 2 characters.').max(100),
  })
  .strict();

// The same details and formats as self-registration (CC-2 FR-REG-01 to 05), without a
// password: the patient sets it through the emailed link.
const walkInSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Enter the full name').max(150),
    email: z.string().trim().toLowerCase().email('Enter an email like name@example.com').max(255),
    mobileNumber: z.preprocess(
      digitsOnly,
      z.string().regex(/^(?:\+94|0)7\d{8}$/, 'Enter a Sri Lankan mobile number like 0771234567'),
    ),
    nicNumber: z.preprocess(
      digitsOnly,
      z
        .string()
        .regex(/^(\d{9}[VvXx]|\d{12})$/, 'Enter an NIC like 199012345678 or 901234567V')
        .transform((v) => v.toUpperCase())
        .optional(),
    ),
    passportNumber: z.preprocess(
      cleanId,
      z
        .string()
        .regex(/^[A-Z0-9]{6,20}$/, 'Enter a passport number using letters and numbers only')
        .optional(),
    ),
    preferredClinicId: positive.optional(),
    // The receptionist confirms the patient was shown the privacy notice (PRV-01).
    privacyConsent: z.literal(true, {
      error: 'Confirm that the patient has seen the privacy notice',
    }),
  })
  .strict()
  .refine((d) => d.nicNumber || d.passportNumber, {
    message: 'Enter the NIC number, or the passport number if they have no NIC',
    path: ['nicNumber'],
  });

const bookingSchema = z
  .object({
    patientId: positive,
    timeSlotId: positive,
    serviceId: positive,
    consultationTypeId: positive,
    reason: z.string().trim().max(500, 'Use 500 characters or fewer.').optional(),
  })
  .strict();

module.exports = { idString, dayQuery, scheduleQuery, searchQuery, walkInSchema, bookingSchema };
