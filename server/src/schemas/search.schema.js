// Query-string rules for the public search (CC-42, UC-08; CC-5 FR-SRCH-01 to 13).
// Query values always arrive as text, so ids and dates are checked and converted here.
const { z } = require('zod');
const { parseDateOnly } = require('../utils/colombo-time');

// An empty box on the form means "no filter", not "an empty value".
const blankToUndefined = (value) =>
  typeof value === 'string' && value.trim() === '' ? undefined : value;
const optional = (schema) => z.preprocess(blankToUndefined, schema.optional());

const id = z
  .string()
  .regex(/^[1-9]\d{0,8}$/, 'Choose an option from the list.')
  .transform(Number);

const name = z.string().trim().max(100, 'Use 100 characters or fewer.');

// The cards show "Dr. Nimal Perera", but names are stored without the title, so a
// search for "Dr Perera" or "dr. perera" drops it first. "Drew" is left alone.
const doctorName = name.transform((value) => value.replace(/^dr\.?(\s+|$)/i, '').trim());

const isRealDate = (value) => {
  try {
    parseDateOnly(value);
    return true;
  } catch {
    return false;
  }
};
const date = z.string().refine(isRealDate, 'Enter a date like 2026-11-20.');

// Pagination (api.md 14.7): page starts at 1, default 20 per page, at most 100.
const page = z.preprocess(
  blankToUndefined,
  z
    .string()
    .regex(/^[1-9]\d{0,5}$/, 'Page must be a whole number from 1.')
    .transform(Number)
    // Zod 4 returns a default as it is, without the checks above, so it must already be a number.
    .default(1),
);
const limit = z.preprocess(
  blankToUndefined,
  z
    .string()
    .regex(/^[1-9]\d{0,2}$/, 'Limit must be a whole number from 1 to 100.')
    .transform(Number)
    .refine((n) => n <= 100, 'Limit must be a whole number from 1 to 100.')
    .default(20),
);

// GET /api/doctors. Filters can be combined; a doctor must match all of them (FR-SRCH-07).
const doctorSearchQuery = z
  .object({
    name: optional(doctorName),
    specialisationId: optional(id),
    serviceId: optional(id),
    clinicId: optional(id),
    consultationTypeId: optional(id),
    availableFrom: optional(date),
    availableTo: optional(date),
    page,
    limit,
  })
  .superRefine((q, ctx) => {
    // UC-08 5b: the end date cannot be before the start date.
    if (q.availableFrom && q.availableTo && q.availableTo < q.availableFrom) {
      ctx.addIssue({
        code: 'custom',
        path: ['availableTo'],
        message: 'The end date must be on or after the start date.',
      });
    }
  });

// GET /api/services (FR-SRCH-03)
const serviceSearchQuery = z.object({
  name: optional(name),
  specialisationId: optional(id),
  page,
  limit,
});

module.exports = { doctorSearchQuery, serviceSearchQuery };
