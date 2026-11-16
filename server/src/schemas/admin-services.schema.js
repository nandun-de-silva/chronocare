// Request shapes for healthcare service management (CC-46, UC-41, CC-75 11.3).
// CC-6 FR-ADM-10: name, description, related specialisation and usual length in minutes.
const { z } = require('zod');

// The message for a field that is missing altogether.
const text = (message) => z.string({ required_error: message, invalid_type_error: message });
const number = (message) => z.number({ required_error: message, invalid_type_error: message });

const name = text('Enter the service name').trim().min(2, 'Enter the service name').max(150);
const description = text('Enter a short description')
  .trim()
  .min(5, 'Enter a short description')
  .max(2000, 'Use at most 2000 characters');
const specialisationId = number('Choose a specialisation')
  .int()
  .positive('Choose a specialisation');
// Usual appointment length: whole minutes from 5 minutes to 4 hours (design choice).
const usualDuration = number('Enter the usual length in minutes')
  .int('Use whole minutes')
  .min(5, 'Use at least 5 minutes')
  .max(240, 'Use at most 240 minutes');

const createServiceSchema = z
  .object({ name, description, specialisationId, usualDuration })
  .strict();

const updateServiceSchema = z
  .object({
    name: name.optional(),
    description: description.optional(),
    specialisationId: specialisationId.optional(),
    usualDuration: usualDuration.optional(),
  })
  .strict()
  .refine((d) => Object.keys(d).length > 0, { message: 'Nothing to change' });

// Which doctors offer the service (the same links as the doctor form in CC-45).
const setServiceDoctorsSchema = z
  .object({ doctorIds: z.array(z.number().int().positive()).max(200) })
  .strict();

// GET /api/admin/services?search=&status=&specialisationId= (FR-ADM-11)
const listServicesQuery = z.object({
  search: z.string().trim().max(100).optional(),
  status: z.enum(['ACTIVE', 'DEACTIVATED']).optional(),
  specialisationId: z.coerce.number().int().positive().optional(),
});

module.exports = {
  createServiceSchema,
  updateServiceSchema,
  setServiceDoctorsSchema,
  listServicesQuery,
};
