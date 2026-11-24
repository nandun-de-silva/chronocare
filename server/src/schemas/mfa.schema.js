// Request shapes for the administrator second factor (CC-91).
const { z } = require('zod');

const totpCode = z
  .string({ message: 'Enter the 6-digit code.' })
  .trim()
  .regex(/^\d{6}$/, 'Enter the 6-digit code.');
const recoveryCode = z
  .string()
  .trim()
  .regex(
    /^[A-Za-z0-9]{4}(-?[A-Za-z0-9]{4}){3}$/,
    'Enter a recovery code like ABCD-EFGH-JKLM-NPQR.',
  );

const mfaVerifySchema = z
  .object({ code: totpCode.optional(), recoveryCode: recoveryCode.optional() })
  .strict()
  .refine((body) => Boolean(body.code) !== Boolean(body.recoveryCode), {
    message: 'Enter one code.',
    path: ['code'],
  });

const mfaConfirmSchema = z.object({ code: totpCode }).strict();
const mfaResetSchema = z
  .object({ password: z.string({ message: 'Enter your password.' }).min(1).max(128) })
  .strict();

module.exports = { mfaVerifySchema, mfaConfirmSchema, mfaResetSchema };
