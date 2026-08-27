
import { z } from 'zod';
import { objectIdValidator } from './common.js';
import { mediaSchema, thumbnailSchema } from './productSchema.js'; // reuse existing ones

// Optional: re-define dimensions if not exported
const dimensionsSchema = z.object({
    length: z.number().min(0, 'Length cannot be negative').optional(),
    width: z.number().min(0, 'Width cannot be negative').optional(),
    height: z.number().min(0, 'Height cannot be negative').optional(),
}).optional();

// 🧩 Core second-hand schema
const createSecondHandProductSchema = z.object({
    userId: objectIdValidator, // user who lists the product

    // Required basics
    name: z.string().trim().nonempty('Name is required'),
    price: z.number().min(0, 'Price cannot be negative'),
    categoryIds: z.array(objectIdValidator).min(1, 'At least one category is required'),
    subCategoryIds: z.array(objectIdValidator).min(1, 'At least one subcategory is required'),

    // Optional common fields
    description: z.unknown().optional(),
    shortDescription: z.string().trim().optional(),
    quantity: z.number().min(0).default(1),
    medias: z.array(mediaSchema).optional().nullable(),
    thumbnailImage: thumbnailSchema.optional().nullable(),
    location: z.string().trim().optional(),
    tags: z.array(z.string().trim().nonempty('Tag cannot be empty')).optional(),

    // Second-hand specific
    condition: z.enum(['like new', 'good', 'fair', 'poor'], {
        required_error: 'Condition is required',
    }),
    usedDuration: z.string().trim().optional(), // e.g. "6 months"
    purchaseDate: z.coerce.date().optional(),
    reasonForSelling: z.string().trim().optional(),

    // Product-level info
    returnPolicy: z.enum(['no return', 'returnable', 'exchangeable']).default('no return'),
    dimensions: dimensionsSchema,
    weight: z.number().min(0, 'Weight cannot be negative').optional(),
    status: z.enum(['active', 'inactive']).default('active'),

    // Disabled vendor-only fields (for clarity, you may drop them later)
    vendorId: z.never().optional(),
    variants: z.never().optional(),
    defaultVariant: z.never().optional(),
    sku: z.string().optional().nullable(),
    // Root-level optional fields expected by some callers/services
    comparePrice: z.number().min(0).optional(),
    brandId: objectIdValidator.optional(),
    uomId: objectIdValidator.optional(),
    isFeatured: z.boolean().optional(),
    // some callers may pass `user` instead of `userId`; accept either
    user: objectIdValidator.optional(),
}).strict();

// 🧩 Update schema (all optional except id)
const updateSecondHandProductSchema = createSecondHandProductSchema
    .extend({
        id: objectIdValidator,
    })
    .partial()
    .strict();

export { createSecondHandProductSchema, updateSecondHandProductSchema };
