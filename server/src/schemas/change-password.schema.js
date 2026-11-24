// Body of POST /api/auth/change-password (CC-95). The same length rules as registration
// (SEC-PW-01). The content rules need the account owner, so the service checks them.
const { z } = require('zod');

const changePasswordSchema = z
  .object({
    currentPassword: z
      .string({ message: 'Enter your current password.' })
      .min(1, 'Enter your current password.')
      .max(128),
    newPassword: z
      .string({ message: 'Enter a new password.' })
      .min(15, 'Use at least 15 characters. A short sentence is easy to remember.')
      .max(64, 'Use 64 characters or fewer'),
  })
  .strict();

module.exports = { changePasswordSchema };
