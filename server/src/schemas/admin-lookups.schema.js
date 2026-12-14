// Request shapes for specialisations and consultation types (CC-45, UC-43, CC-75 11.5).
const { z } = require('zod');

const name = z.string().trim().min(2, 'Enter a name').max(100, 'Use at most 100 characters');
const description = z.string().trim().max(500, 'Use at most 500 characters');

const addItemSchema = z.object({ name, description: description.optional() }).strict();

const updateItemSchema = z
  .object({
    name: name.optional(),
    description: description.nullable().optional(),
    isActive: z.boolean().optional(),
  })
  .strict()
  .refine((d) => Object.keys(d).length > 0, { message: 'Nothing to change' });

module.exports = { addItemSchema, updateItemSchema };
