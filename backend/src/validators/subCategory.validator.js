
import { z } from 'zod';

/* MongoDB ObjectId: 24-hex - case-insensitive */
const objectIdPattern = /^[0-9a-fA-F]{24}$/;

const subCategoryZ = z.object({
    name: z.string().trim().min(1, 'Name is required'),

    status: z.enum(['active', 'inactive']).default('inactive'),

    categoryId: z
        .string()
        .regex(objectIdPattern, 'Invalid Category ID'),

    image: z
        .object({
            url: z.string().trim().url('Image URL must be valid').optional(),
            publicId: z.string().trim().optional(),
            resourceType: z.enum(['image']).default('image'),
            altText: z.string().trim().optional(),
        })
        .partial()
        .optional(),

});

export { subCategoryZ };
