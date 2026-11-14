// Body of POST /api/auth/verify-email (CC-38). The token is the base64url text from the
// link; real tokens are 43 characters, so anything far outside that is refused early.
const { z } = require('zod');

const verifyEmailSchema = z
  .object({
    token: z.string().min(20).max(200),
  })
  .strict();

module.exports = { verifyEmailSchema };
