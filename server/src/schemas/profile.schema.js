// Body of PATCH /api/users/me (CC-50, UC-10; CC-5 FR-PPROF-03 to 05, 07).
// The same name and mobile rules as registration, so a profile can never hold a value
// that registration would refuse. Email, NIC and passport are NOT in this list, and
// .strict() refuses any field that is not, so they cannot be changed here (FR-PPROF-07).
const { z } = require('zod');

const digitsOnly = (v) => (typeof v === 'string' ? v.replace(/[\s-]/g, '') : v);
// An empty box means "no value", stored as null.
const blankToNull = (v) => (typeof v === 'string' && v.trim() === '' ? null : v);

const optionalId = z.number().int().positive().nullable().optional();

const updateProfileSchema = z
  .object({
    fullName: z
      .string({ message: 'Enter your full name' })
      .trim()
      .min(2, 'Enter your full name')
      .max(150)
      .optional(),
    mobileNumber: z
      .preprocess(
        digitsOnly,
        z.string().regex(/^(?:\+94|0)7\d{8}$/, 'Enter a mobile number like 0771234567'),
      )
      .optional(),
    address: z
      .preprocess(blankToNull, z.string().trim().max(500, 'Use 500 characters or fewer').nullable())
      .optional(),
    preferredClinicId: optionalId,
    preferredConsultationTypeId: optionalId,
    preferredContactMethod: z.enum(['EMAIL', 'SMS', 'PHONE']).nullable().optional(),
    remindersEnabled: z.boolean().optional(),
    emailCopyEnabled: z.boolean().optional(),
  })
  .strict()
  .refine((body) => Object.keys(body).length > 0, {
    message: 'Change at least one field.',
    path: ['fullName'],
  });

module.exports = { updateProfileSchema };
