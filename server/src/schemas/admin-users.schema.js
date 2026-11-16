// Request shapes for the administrator's user management (CC-40, CC-75 11.1).
const { z } = require('zod');

// Staff accounts made on this page. Doctors are created with their profile
// (specialisation, SLMC number) on the Doctors page (CC-45), patients by registering.
const STAFF_ROLES = ['RECEPTIONIST', 'ADMIN'];

const fullName = z.string().trim().min(2, 'Enter the full name').max(150);
const email = z
  .string()
  .trim()
  .toLowerCase()
  .email('Enter an email like name@example.com')
  .max(255);
const clinicIds = z.array(z.number().int().positive()).max(50);

const createUserSchema = z
  .object({
    fullName,
    email,
    role: z.enum(STAFF_ROLES, { message: 'Choose Receptionist or Administrator' }),
    clinicIds: clinicIds.default([]),
  })
  .strict();

const updateUserSchema = z
  .object({ fullName: fullName.optional(), email: email.optional() })
  .strict()
  .refine((d) => d.fullName !== undefined || d.email !== undefined, {
    message: 'Nothing to change',
  });

const changeRoleSchema = z
  .object({ role: z.enum(STAFF_ROLES, { message: 'Choose Receptionist or Administrator' }) })
  .strict();

const setClinicsSchema = z.object({ clinicIds }).strict();

// GET /api/admin/users?search=&role=&status=&page=
const listUsersQuery = z.object({
  search: z.string().trim().max(100).optional(),
  role: z.enum(['PATIENT', 'DOCTOR', 'RECEPTIONIST', 'ADMIN']).optional(),
  status: z.enum(['ACTIVE', 'PENDING_SETUP', 'DEACTIVATED']).optional(),
  page: z.coerce.number().int().min(1).max(10000).default(1),
});

const userIdParam = z.coerce.number().int().positive();

module.exports = {
  STAFF_ROLES,
  createUserSchema,
  updateUserSchema,
  changeRoleSchema,
  setClinicsSchema,
  listUsersQuery,
  userIdParam,
};
