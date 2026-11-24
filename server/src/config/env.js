// Loads server/.env and checks every setting once at start-up, so a missing or
// wrong value stops the server with a clear message instead of failing later.
// The rest of the code imports this file and never reads process.env directly.
require('dotenv').config();
const { z } = require('zod');

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  CLIENT_ORIGIN: z.string().url().default('http://localhost:5173'),
  DATABASE_URL: z.string().min(1, 'is missing - copy server/.env.example to server/.env'),
  PASSWORD_PEPPER: z.string().min(32, 'must be at least 32 characters (see .env.example)'),
  // Signs the cc_session cookie (CC-30 3.2). Different from the pepper.
  JWT_SECRET: z.string().min(32, 'must be at least 32 characters (see .env.example)'),
  // Encrypts administrators' TOTP secrets (CC-91): 64 hex characters. Needed in production.
  MFA_ENCRYPTION_KEY: z
    .string()
    .regex(/^[0-9a-fA-F]{64}$/, 'must be 64 hex characters (see .env.example)')
    .optional(),
  // Email (CC-38). In development Mailpit catches every email: SMTP on 1025, inbox on http://localhost:8025.
  SMTP_HOST: z.string().min(1).default('localhost'),
  SMTP_PORT: z.coerce.number().int().positive().default(1025),
  // true only for providers that use SMTPS on port 465. Mailpit uses plain SMTP.
  SMTP_SECURE: z
    .enum(['true', 'false'])
    .default('false')
    .transform((v) => v === 'true'),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  MAIL_FROM: z.string().min(3).default('ChronoCare <no-reply@chronocare.test>'),
});

const parsed = schema
  .superRefine((value, ctx) => {
    if (value.NODE_ENV === 'production' && !value.MFA_ENCRYPTION_KEY) {
      ctx.addIssue({
        code: 'custom',
        path: ['MFA_ENCRYPTION_KEY'],
        message: 'is required in production',
      });
    }
  })
  .safeParse(process.env);

if (!parsed.success) {
  const problems = parsed.error.issues.map((i) => `  - ${i.path.join('.')} ${i.message}`);
  console.error(`Invalid settings in server/.env:\n${problems.join('\n')}`);
  process.exit(1);
}

module.exports = parsed.data;
