// Query rules for the administrator's audit log (CC-57, UC-07; CC-9 SEC-LOG-04).
const { z } = require('zod');

const blankToUndefined = (value) =>
  typeof value === 'string' && value.trim() === '' ? undefined : value;
const optional = (schema) => z.preprocess(blankToUndefined, schema.optional());

// A real calendar date in YYYY-MM-DD form, so 2026-02-31 is refused.
const isRealDate = (value) => {
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
};
const dateOnly = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use a valid date.')
  .refine(isRealDate, 'Use a valid date.');

const auditLogQuery = z
  .object({
    search: optional(z.string().trim().max(100)),
    action: optional(
      z
        .string()
        .trim()
        .max(100)
        .regex(/^[A-Z_:]+$/),
    ),
    from: optional(dateOnly),
    to: optional(dateOnly),
    page: optional(
      z
        .string()
        .regex(/^[1-9]\d{0,5}$/)
        .transform(Number),
    ),
  })
  .strict()
  .refine((q) => !q.from || !q.to || q.from <= q.to, {
    message: 'The start date must be on or before the end date.',
    path: ['to'],
  });

module.exports = { auditLogQuery };
