// Rules for POST /api/auth/login (CC-2 FR-LOG-01, CC-9 SEC-IN-01).
// Only the shape is checked here; whether the details are right is checked by the service.
const { z } = require('zod');

const loginSchema = z
  .object({
    email: z.string().trim().toLowerCase().email('Enter an email like name@example.com').max(255),
    password: z.string().min(1, 'Enter your password').max(64),
  })
  .strict();

module.exports = { loginSchema };
