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
  // Demo and production (CC-96, CC-30 section 6, docs/deployment.md).
  // With both files set, the API itself answers over HTTPS (TLS 1.2 or later).
  TLS_CERT_FILE: z.string().min(1).optional(),
  TLS_KEY_FILE: z.string().min(1).optional(),
  // A plain HTTP port that only sends browsers on to the HTTPS address (SEC-DATA-01).
  HTTP_REDIRECT_PORT: z.coerce.number().int().positive().optional(),
  // How many proxies stand in front of the API: 0 = none (the laptop demo),
  // 1 = one HTTPS proxy. Rate limits and the audit log then read the real client IP.
  TRUST_PROXY: z.coerce.number().int().min(0).max(5).default(0),
  // true = the API also serves the built React site (client/dist) on the same address.
  SERVE_CLIENT: z
    .enum(['true', 'false'])
    .default('false')
    .transform((v) => v === 'true'),
  // Daily backups (CC-96, CC-30 section 6 Backups). Only the backup jobs read these.
  // The folder must not be inside the repository; the key is never stored with the backups.
  BACKUP_DIR: z.string().min(1).optional(),
  BACKUP_ENCRYPTION_KEY: z
    .string()
    .regex(/^[0-9a-fA-F]{64}$/, 'must be 64 hex characters (see .env.example)')
    .optional(),
  BACKUP_RETENTION_DAYS: z.coerce.number().int().min(1).max(365).default(30),
  // Folder with mysqldump and mysql, when they are not on the PATH.
  MYSQL_BIN_DIR: z.string().min(1).optional(),
});

const parsed = schema
  .superRefine((value, ctx) => {
    const problem = (path, message) => ctx.addIssue({ code: 'custom', path: [path], message });
    if (Boolean(value.TLS_CERT_FILE) !== Boolean(value.TLS_KEY_FILE)) {
      problem('TLS_KEY_FILE', 'and TLS_CERT_FILE must be set together');
    }
    if (value.HTTP_REDIRECT_PORT && !value.TLS_CERT_FILE) {
      problem('HTTP_REDIRECT_PORT', 'needs TLS_CERT_FILE and TLS_KEY_FILE');
    }
    if (value.NODE_ENV !== 'production') return;
    if (!value.MFA_ENCRYPTION_KEY) problem('MFA_ENCRYPTION_KEY', 'is required in production');
    // SEC-DATA-01: production never runs over plain HTTP. Either the API has its own
    // certificate, or it sits behind an HTTPS proxy (TRUST_PROXY 1 or more).
    if (!value.TLS_CERT_FILE && value.TRUST_PROXY === 0) {
      problem('TLS_CERT_FILE', 'is required in production unless TRUST_PROXY is set (HTTPS proxy)');
    }
    if (!value.CLIENT_ORIGIN.startsWith('https://')) {
      problem('CLIENT_ORIGIN', 'must start with https:// in production');
    }
  })
  .safeParse(process.env);

if (!parsed.success) {
  const problems = parsed.error.issues.map((i) => `  - ${i.path.join('.')} ${i.message}`);
  console.error(`Invalid settings in server/.env:\n${problems.join('\n')}`);
  process.exit(1);
}

module.exports = parsed.data;
