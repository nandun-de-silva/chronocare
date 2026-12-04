// Request shapes for doctor management (CC-45, UC-39, UC-40, CC-75 11.2).
// CC-6 FR-ADM-01: full name, specialisation, SLMC number, email and mobile number.
const { z } = require('zod');

const id = z.number().int().positive();
const ids = z.array(id).max(50);

// The message for a field that is missing altogether.
const text = (message) => z.string({ error: message });

// CC-129: the site adds "Dr" in front of doctor names itself, so a title typed at the start
// ("Dr", "Dr.", "Doctor", any case, then a space) is removed before the length check.
// Names that only start with those letters, like "Drew Silva", are not changed.
const TITLE = /^(?:dr\.?|doctor)\s+/i;
const fullName = text('Enter the full name')
  .trim()
  .transform((name) => name.replace(TITLE, ''))
  .pipe(z.string().min(2, 'Enter the full name').max(150));
const email = text('Enter the email address')
  .trim()
  .toLowerCase()
  .email('Enter an email like name@example.com')
  .max(255);
// Same rule as registration: spaces and dashes are removed first.
const mobileNumber = z.preprocess(
  (v) => (typeof v === 'string' ? v.replace(/[\s-]/g, '') : v),
  text('Enter the mobile number').regex(
    /^(?:\+94|0)7\d{8}$/,
    'Enter a Sri Lankan mobile number like 0771234567',
  ),
);
// SLMC registration numbers are kept as text (letters, digits and dashes), upper case.
const slmcNumber = text('Enter the SLMC registration number')
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9-]{3,50}$/, 'Enter the SLMC registration number (letters, digits and dashes)');
const specialisationId = z
  .number({ error: 'Choose a specialisation' })
  .int()
  .positive('Choose a specialisation');
const clinicIds = z
  .array(id, {
    // Zod 4: the message is used only when the field is missing, as required_error was in Zod 3.
    error: (issue) => (issue.input === undefined ? 'Choose at least one clinic' : undefined),
  })
  .min(1, 'Choose at least one clinic')
  .max(50);

const createDoctorSchema = z
  .object({
    fullName,
    email,
    mobileNumber,
    slmcNumber,
    specialisationId,
    clinicIds,
    serviceIds: ids.default([]),
    consultationTypeIds: ids.default([]),
  })
  .strict();

// Every field is optional; only the ones sent are changed (FR-ADM-05).
const updateDoctorSchema = z
  .object({
    fullName: fullName.optional(),
    email: email.optional(),
    mobileNumber: mobileNumber.optional(),
    slmcNumber: slmcNumber.optional(),
    specialisationId: specialisationId.optional(),
    clinicIds: clinicIds.optional(),
    serviceIds: ids.optional(),
    consultationTypeIds: ids.optional(),
  })
  .strict()
  .refine((d) => Object.keys(d).length > 0, { message: 'Nothing to change' });

const setClinicsSchema = z.object({ clinicIds }).strict();
const setServicesSchema = z.object({ serviceIds: ids }).strict();
const setConsultationTypesSchema = z.object({ consultationTypeIds: ids }).strict();

// GET /api/admin/doctors?search=&specialisationId=&clinicId=&status=&page= (FR-ADM-06)
const listDoctorsQuery = z.object({
  search: z.string().trim().max(100).optional(),
  specialisationId: z.coerce.number().int().positive().optional(),
  clinicId: z.coerce.number().int().positive().optional(),
  status: z.enum(['ACTIVE', 'DEACTIVATED']).optional(),
  page: z.coerce.number().int().min(1).max(10000).default(1),
});

// UC-40: the status the administrator saw, so a change made meanwhile is not overwritten.
const expectedStatus = z.enum(['Confirmed', 'Rescheduled']);
const cancelAppointmentSchema = z.object({ expectedStatus }).strict();
// excludeClinicId: set when the clinic itself is being deactivated (CC-55, UC-42 3a.2).
const reassignSchema = z
  .object({ doctorId: id, expectedStatus, excludeClinicId: id.optional() })
  .strict();
// GET /api/admin/appointments/:id/reassign-options?excludeClinicId=2
const reassignOptionsQuery = z.object({
  excludeClinicId: z.coerce.number().int().positive().optional(),
});

const idParam = z.coerce.number().int().positive();

module.exports = {
  createDoctorSchema,
  updateDoctorSchema,
  setClinicsSchema,
  setServicesSchema,
  setConsultationTypesSchema,
  listDoctorsQuery,
  cancelAppointmentSchema,
  reassignSchema,
  reassignOptionsQuery,
  idParam,
};
