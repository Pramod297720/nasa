
import { z } from 'zod';
import { mediaSchema, objectIdValidator } from './common.js';

const createServiceCategorySchema = z.object({
    name: z.string().min(2),
    image: mediaSchema.optional(),
    status: z.enum(['active', 'inactive']).default('active'),
});

const updateServiceCategorySchema = createServiceCategorySchema.partial().extend({
    id: objectIdValidator,
});
export { createServiceCategorySchema, updateServiceCategorySchema };
