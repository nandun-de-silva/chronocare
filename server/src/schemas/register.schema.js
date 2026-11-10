// Rules for POST /api/auth/register (CC-2 FR-REG-01 to 05, CC-9 SEC-PW-01, SEC-IN-01).
// Zod checks the request body before any code touches the database.
const { z } = require('zod');

// Remove spaces and dashes people type, e.g. "077 123-4567".
const digitsOnly = (v) => (typeof v === 'string' ? v.replace(/[\s-]/g, '') : v);

const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Enter your full name').max(150),
    email: z.string().trim().toLowerCase().email('Enter an email like name@example.com').max(255),
    mobileNumber: z.preprocess(
      digitsOnly,
      z.string().regex(/^(?:\+94|0)7\d{8}$/, 'Enter a Sri Lankan mobile number like 0771234567'),
    ),
    // Only collected if the team agrees AS-02; optional until then.
    nicNumber: z.preprocess(
      digitsOnly,
      z
        .string()
        .regex(/^(\d{9}[VvXx]|\d{12})$/, 'Enter an NIC like 199012345678 or 901234567V')
        .transform((v) => v.toUpperCase()) // store 901234567v as 901234567V
        .optional(),
    ),
    password: z
      .string()
      .min(15, 'Use at least 15 characters. A short sentence is easy to remember.')
      .max(64, 'Use 64 characters or fewer'),
    preferredClinicId: z.number().int().positive().optional(),
    preferredConsultationTypeId: z.number().int().positive().optional(),
    preferredContactMethod: z.enum(['EMAIL', 'SMS', 'PHONE']).optional(),
    privacyConsent: z.literal(true, {
      errorMap: () => ({ message: 'You must agree to the privacy notice to register' }),
    }),
  })
  .strict(); // any extra field (for example "role") is refused, FR-REG-06

module.exports = { registerSchema };
