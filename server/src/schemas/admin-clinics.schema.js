// Request rules for clinic and doctor schedule management (CC-55, UC-42 and UC-44;
// CC-6 FR-ADM-13 to 19). Zod 4: messages use { error } (see CC-90).
const { z } = require('zod');

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const text = (message, max) => z.string({ error: message }).trim().min(1, message).max(max);
const time = (message) => z.string({ error: message }).regex(/^([01]\d|2[0-3]):[0-5]\d$/, message);

// Sri Lankan phone number, landline or mobile: 0112345678 or +94112345678.
const phoneNumber = z
  .string({ error: 'Enter the phone number' })
  .transform((v) => v.replace(/[\s-]/g, ''))
  .pipe(z.string().regex(/^(?:\+94|0)\d{9}$/, 'Enter a phone number like 0112345678'));

// One row per day of the week (0 = Sunday ... 6 = Saturday), FR-ADM-13.
const openingDay = z
  .object({
    weekday: z.number().int().min(0).max(6),
    isClosed: z.boolean(),
    opensAt: time('Use the 24-hour format, for example 08:00').optional(),
    closesAt: time('Use the 24-hour format, for example 17:00').optional(),
  })
  .strict();

const openingHours = z
  .array(openingDay, { error: 'Enter the opening hours for each day of the week' })
  .length(7, 'Enter the opening hours for each day of the week')
  .superRefine((days, ctx) => {
    const weekdays = new Set(days.map((d) => d.weekday));
    if (weekdays.size !== 7) {
      ctx.addIssue({ code: 'custom', message: 'Enter each day of the week once' });
      return;
    }
    for (const day of days) {
      if (day.isClosed) continue;
      const name = DAY_NAMES[day.weekday];
      if (!day.opensAt || !day.closesAt) {
        ctx.addIssue({ code: 'custom', message: `${name}: enter the opening and closing times` });
      } else if (day.closesAt <= day.opensAt) {
        // "HH:mm" strings compare correctly as text.
        ctx.addIssue({
          code: 'custom',
          message: `${name}: the closing time must be after the opening time`,
        });
      }
    }
  });

const clinicFields = {
  name: text('Enter the clinic name', 150),
  address: text('Enter the address', 500),
  city: text('Enter the city', 100),
  phoneNumber,
  email: z
    .string({ error: 'Enter the email address' })
    .trim()
    .toLowerCase()
    .max(255)
    .email('Enter an email address like clinic@example.com'),
  openingHours,
};

// POST /api/admin/clinics: every field is required (FR-ADM-13).
const createClinicSchema = z.object(clinicFields).strict();

// PATCH /api/admin/clinics/:id: change any of them, at least one (FR-ADM-14).
const updateClinicSchema = z
  .object(clinicFields)
  .partial()
  .strict()
  .refine((body) => Object.keys(body).length > 0, { message: 'Change at least one field.' });

const listClinicsQuery = z.object({
  search: z.string().trim().max(100).optional(),
  status: z.enum(['ACTIVE', 'DEACTIVATED']).optional(),
});

// A doctor's consultation session (FR-ADM-16). Times are Sri Lanka time.
const sessionFields = {
  clinicId: z.number({ error: 'Choose a clinic' }).int().positive('Choose a clinic'),
  date: z
    .string({ error: 'Enter the date' })
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Enter the date as YYYY-MM-DD'),
  startTime: time('Enter the start time, for example 09:00'),
  endTime: time('Enter the end time, for example 12:00'),
  slotLength: z
    .number({ error: 'Enter the slot length in minutes' })
    .int('Enter the slot length in whole minutes')
    .min(5, 'Slots must be at least 5 minutes')
    .max(240, 'Slots can be at most 240 minutes'),
};
const endAfterStart = [
  (s) => s.endTime > s.startTime,
  { message: 'The end time must be after the start time', path: ['endTime'] },
];
// PATCH /api/admin/sessions/:id: the session's doctor never changes.
const sessionSchema = z
  .object(sessionFields)
  .strict()
  .refine(...endAfterStart);
// POST /api/admin/sessions (CC-75 6): the same, plus whose session it is.
const createSessionSchema = z
  .object({
    doctorId: z.number({ error: 'Choose a doctor' }).int().positive('Choose a doctor'),
    ...sessionFields,
  })
  .strict()
  .refine(...endAfterStart);

// GET /api/admin/doctors/:id/sessions?from=&to= (dates, Sri Lanka time)
const sessionsQuery = z.object({
  from: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  to: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
});

// GET /api/admin/sessions/:id/affected-appointments?appointmentIds=4,9
const affectedQuery = z.object({
  appointmentIds: z
    .string()
    .regex(/^\d{1,9}(,\d{1,9}){0,99}$/)
    .transform((v) => v.split(',').map(Number))
    .optional(),
});

module.exports = {
  DAY_NAMES,
  createClinicSchema,
  updateClinicSchema,
  listClinicsQuery,
  sessionSchema,
  createSessionSchema,
  sessionsQuery,
  affectedQuery,
};
