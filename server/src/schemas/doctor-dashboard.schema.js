'use strict';

// Query validation for the authenticated doctor's dashboard (CC-49).
const { z } = require('zod');

const doctorDashboardQuery = z
  .object({
    from: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD for the start date.')
      .optional(),

    to: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD for the end date.')
      .optional(),

    clinicId: z
      .string()
      .regex(/^[1-9]\d{0,8}$/, 'Choose a valid clinic.')
      .optional(),
  })
  .strict();

module.exports = { doctorDashboardQuery };
