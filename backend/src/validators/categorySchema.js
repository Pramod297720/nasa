
import { z } from 'zod';
import { mediaSchema, objectIdValidator } from './common.js';

const createCategorySchema = z.object({
    name: z.string().min(2),
    image: mediaSchema.optional(),
    status: z.enum(['active', 'inactive']).default('active'),
    backgroundColor: z.string().optional().nullable(),
    order: z.number().min(1).max(5).optional(),
    listingOrder: z.number().refine((val) => Number.isInteger(val), { message: 'listingOrder must be an integer' }).optional(),
});

const updateCategorySchema = createCategorySchema.partial().extend({
    id: objectIdValidator,
});
export { createCategorySchema, updateCategorySchema };
