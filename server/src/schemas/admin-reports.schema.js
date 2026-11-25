// Filters for the administrator reports (CC-56, UC-45; CC-6 FR-RPT-02, 03; CC-75 12.1).
const { z } = require('zod');

const date = (message) =>
  z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, message)
    .refine((v) => !Number.isNaN(Date.parse(`${v}T00:00:00Z`)), message);

const MAX_DAYS = 366;
const days = (from, to) =>
  (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86400000;

// GET /api/admin/reports/:type?from=&to=&clinicId=&groupBy=
const reportQuery = z
  .object({
    from: date('Enter the start date as YYYY-MM-DD').optional(),
    to: date('Enter the end date as YYYY-MM-DD').optional(),
    clinicId: z.coerce.number().int().positive().optional(),
    groupBy: z.enum(['day', 'week', 'month']).optional(),
  })
  .strict()
  .superRefine((q, ctx) => {
    if (q.from && q.to && q.to < q.from) {
      // UC-45 6a, FR-RPT-02
      ctx.addIssue({
        code: 'custom',
        path: ['to'],
        message: 'The end date must be on or after the start date.',
      });
    } else if (q.from && q.to && days(q.from, q.to) >= MAX_DAYS) {
      ctx.addIssue({
        code: 'custom',
        path: ['to'],
        message: 'Choose a period of up to one year.',
      });
    }
  });

const REPORT_TYPES = ['appointments', 'cancellations', 'clinics', 'services', 'users'];

module.exports = { reportQuery, REPORT_TYPES };
