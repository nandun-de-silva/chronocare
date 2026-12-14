// Rules for POST /api/auth/register (CC-2 FR-REG-01 to 05, CC-9 SEC-PW-01, SEC-IN-01).
// Zod checks the request body before any code touches the database.
const { z } = require('zod');

// Remove spaces and dashes people type, e.g. "077 123-4567".
const digitsOnly = (v) => (typeof v === 'string' ? v.replace(/[\s-]/g, '') : v);

// Passport numbers: remove spaces and use capitals, e.g. "n 1234567" -> "N1234567".
const cleanId = (v) => (typeof v === 'string' ? v.replace(/\s/g, '').toUpperCase() : v);

const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Enter your full name').max(150),
    email: z.string().trim().toLowerCase().email('Enter an email like name@example.com').max(255),
    mobileNumber: z.preprocess(
      digitsOnly,
      z.string().regex(/^(?:\+94|0)7\d{8}$/, 'Enter a Sri Lankan mobile number like 0771234567'),
    ),
    // AS-02 (agreed at CC-16): NIC for citizens, passport for non-citizens.
    // At least one of the two is required (the refine rule at the end).
    nicNumber: z.preprocess(
      digitsOnly,
      z
        .string()
        .regex(/^(\d{9}[VvXx]|\d{12})$/, 'Enter an NIC like 199012345678 or 901234567V')
        .transform((v) => v.toUpperCase()) // store 901234567v as 901234567V
        .optional(),
    ),
    // Formats differ by country, so only letters and digits, 6 to 20 characters.
    passportNumber: z.preprocess(
      cleanId,
      z
        .string()
        .regex(/^[A-Z0-9]{6,20}$/, 'Enter a passport number using letters and numbers only')
        .optional(),
    ),
    password: z
      .string()
      .min(15, 'Use at least 15 characters. A short sentence is easy to remember.')
      .max(64, 'Use 64 characters or fewer'),
    preferredClinicId: z.number().int().positive().optional(),
    preferredConsultationTypeId: z.number().int().positive().optional(),
    preferredContactMethod: z.enum(['EMAIL', 'SMS', 'PHONE']).optional(),
    // The version the patient was shown; the server checks it is still the current one.
    privacyNoticeVersion: z
      .string({
        // Zod 4: the message is used only when the field is missing, as required_error was in Zod 3.
        error: (issue) =>
          issue.input === undefined ? 'Read the privacy notice before you register' : undefined,
      })
      .min(1)
      .max(30),
    privacyConsent: z.literal(true, {
      error: 'Confirm that you have read the privacy notice to register',
    }),
  })
  .strict() // any extra field (for example "role") is refused, FR-REG-06
  .refine((d) => d.nicNumber || d.passportNumber, {
    message: 'Enter your NIC number, or your passport number if you do not have an NIC',
    path: ['nicNumber'], // the error is shown under the NIC box
  });

module.exports = { registerSchema };
