// Query and path rules for the logged-in user's notifications (CC-53, api.md 10).
const { z } = require('zod');

const notificationListQuery = z
  .object({
    // Default set in the transform: Zod 4 returns a .default() value unparsed (CC-90).
    page: z
      .string()
      .regex(/^[1-9]\d{0,5}$/)
      .optional()
      .transform((v) => (v === undefined ? 1 : Number(v))),
  })
  .strict();

const notificationIdParam = z
  .string()
  .regex(/^[1-9]\d{0,9}$/)
  .transform(Number);

module.exports = { notificationListQuery, notificationIdParam };
