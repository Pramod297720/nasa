
// validators/subCategorySchema.js
import { z } from 'zod';

const imageSchema = z.object({
    url: z.string().url().optional(),
    publicId: z.string().min(1, 'publicId is required'),
    resourceType: z.string().optional(),
    altText: z.string().optional(),
}).partial();


const createSubCategorySchema = z.object({
    name: z.string().min(1, 'Name is required'),
    status: z.enum(['active', 'inactive']).optional(),
    categoryId: z.string().min(1, 'Category ID is required'),
    image: imageSchema.optional(),
});

const updateSubCategorySchema = createSubCategorySchema.partial();

export { createSubCategorySchema, updateSubCategorySchema };
// This code defines the validation schemas for creating and updating subcategories using Zod.