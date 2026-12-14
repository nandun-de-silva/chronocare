// Bodies of POST /api/auth/forgot-password and /reset-password (CC-39, CC-30 4.6).
const { z } = require('zod');

const forgotPasswordSchema = z
  .object({
    email: z.string().trim().toLowerCase().email('Enter an email like name@example.com').max(255),
  })
  .strict();

// Same length rules as registration (SEC-PW-01). The content rules (breached list,
// name, email) need the account owner, so the service checks them.
const resetPasswordSchema = z
  .object({
    token: z.string().min(20).max(200),
    password: z
      .string()
      .min(15, 'Use at least 15 characters. A short sentence is easy to remember.')
      .max(64, 'Use 64 characters or fewer'),
  })
  .strict();

module.exports = { forgotPasswordSchema, resetPasswordSchema };
