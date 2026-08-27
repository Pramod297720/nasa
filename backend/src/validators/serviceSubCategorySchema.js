
// validators/subCategorySchema.js
import { z } from 'zod';

const imageSchema = z.object({
    url: z.string().url().optional(),
    publicId: z.string().min(1, 'publicId is required'),
    resourceType: z.string().optional(),
    altText: z.string().optional(),
}).partial();

const createServiceSubCategorySchema = z.object({
    name: z.string().min(1, 'Name is required'),
    status: z.enum(['active', 'inactive']).optional(),
    serviceCategory: z.string().min(1, 'Service Category ID is required'),
    image: imageSchema.optional(),
});

const updateServiceSubCategorySchema = createServiceSubCategorySchema.partial();

export { createServiceSubCategorySchema, updateServiceSubCategorySchema };
// This code defines the validation schemas for creating and updating subcategories using Zod.