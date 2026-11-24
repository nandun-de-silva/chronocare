// Body of POST /api/users/me/close-account (CC-93). The patient must tick the box (UC-49 step 3).
const { z } = require('zod');

const closureRequestSchema = z
  .object({
    confirm: z.literal(true, {
      errorMap: () => ({ message: 'Tick the box to confirm that your data will be erased.' }),
    }),
  })
  .strict();

module.exports = { closureRequestSchema };
