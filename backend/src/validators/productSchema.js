import { z } from 'zod';
import { objectIdValidator } from './common.js';

const mediaSchema = z.object({
    id: objectIdValidator.optional(), // Allow id for existing media objects
    url: z.string().trim().url('Invalid image URL').nonempty('Image URL is required'),
    publicId: z.string().trim().optional(),
    resourceType: z.enum(['image', 'video']).default('image').optional(),
    altText: z.string().trim().optional(),
    thumbnail: z.object({
        url: z.string().trim().url('Invalid thumbnail URL').optional(),
        publicId: z.string().trim().optional(),
        altText: z.string().trim().optional(),
        resourceType: z.enum(['image']).default('image').optional(),
    }).optional(),
    isThumbnail: z.boolean().default(false).optional(),
}).strict();

const thumbnailSchema = z.object({
    url: z.string().trim().url('Invalid thumbnail URL').nonempty('Thumbnail URL is required'),
    publicId: z.string().trim().optional(),
    altText: z.string().trim().optional(),
    resourceType: z.enum(['image']).default('image').optional(),
}).strict();

const dimensionsSchema = z.object({
    length: z.number().min(0, 'Length cannot be negative').optional(),
    width: z.number().min(0, 'Width cannot be negative').optional(),
    height: z.number().min(0, 'Height cannot be negative').optional(),
}).optional();

const createVariantSchema = z.object({
    name: z.string().trim().nonempty('Variant name is required'),
    quantity: z.number().min(0).default(0),
    price: z.number().min(0).default(0),
    comparePrice: z.number().min(0).optional(),
    uomId: objectIdValidator,
    medias: z.array(mediaSchema).optional(),
    // thumbnail: thumbnailSchema.optional(),
    product: objectIdValidator.optional(),
    variantType: z.enum(['color', 'size', 'material', 'quantity', 'weight', 'custom']).optional(),
    variantTypeValue: z.string().trim().optional(),
    status: z.enum(['active', 'inactive']).default('active'),
    isDefaultVariant: z.boolean().default(false),
    dimensions: dimensionsSchema,
    weight: z.number().min(0).optional(),
    // Allow but ignore sku field for backward compatibility
    sku: z.string().optional()
}).passthrough();

const updateVariantSchema = createVariantSchema.extend({
    id: objectIdValidator
}).partial().passthrough();

// const baseProductSchema = z.object({
//     name: z.string().trim().nonempty('Name is required'),
//     slug: z.string().trim().nonempty('Slug is required').optional().nullable(),
//     description: z.string().trim().optional(),
//     shortDescription: z.string().trim().optional(),
//     sku: z.string().trim().optional(),
//     status: z.enum(['active', 'inactive']).default('active'),
//     quantity: z.number().min(0).default(0),
//     price: z.number().min(0, 'Price cannot be negative'),
//     comparePrice: z.number().min(0).optional(),
//     subCategoryId: objectIdValidator,
//     brandId: objectIdValidator.optional(),
//     vendorId: objectIdValidator,
//     variants: z.array(createVariantSchema).optional(),
//     defaultVariant: createVariantSchema.optional(),
//     uomId: objectIdValidator.optional(),
//     medias: z.array(mediaSchema).optional(),
//     thumbnailImage: thumbnailSchema.optional().nullable(),
//     tags: z.array(z.string().trim().nonempty('Tag cannot be empty')).optional(),
//     location: z.string().trim().optional(),
//     returnPolicy: z.enum(['no return', 'returnable', 'exchangeable']).default('no return'),
//     dimensions: dimensionsSchema,
//     weight: z.number().min(0, 'Weight cannot be negative').optional(),
// }).strict();


// const createProductSchema = baseProductSchema;

// const updateProductSchema = baseProductSchema
//     .extend({
//         id: objectIdValidator,
//         variants: z.array(updateVariantSchema).optional(),
//         defaultVariant: updateVariantSchema.optional(),
//     })
//     .partial()
//     .strict();


const baseProductObjectSchema = z.object({
    name: z.string().trim().nonempty('Name is required'),
    slug: z.string().trim().nonempty('Slug is required').optional().nullable(),
    description: z.string().trim().optional(),
    shortDescription: z.string().trim().optional(),
    sku: z.string().trim().optional(),
    status: z.enum(['active', 'inactive']).default('active'),
    quantity: z.number().min(0).default(0),
    price: z.number().min(0, 'Price cannot be negative').default(0),
    comparePrice: z.number().min(0).optional(),
    isSecondHand: z.boolean().default(false).optional(),
    isFeatured: z.boolean().default(false).optional(),
    categoryIds: z.array(objectIdValidator).min(1, 'At least one category is required'),
    subCategoryIds: z.array(objectIdValidator).min(1, 'At least one subcategory is required'),
    brandId: objectIdValidator.optional(),
    vendorId: objectIdValidator,
    variants: z.array(createVariantSchema).optional(),
    defaultVariant: createVariantSchema.optional(),
    uomId: objectIdValidator.optional(),
    medias: z.array(mediaSchema).optional(),
    thumbnailImage: thumbnailSchema.optional().nullable(),
    tags: z.array(z.string().trim().nonempty('Tag cannot be empty')).optional(),
    location: z.string().trim().optional(),
    returnPolicy: z.enum(['no return', 'returnable', 'exchangeable']).default('no return'),
    returnWindowDays: z.number().int().min(0).default(0).optional(),
    warrantyText: z.string().trim().max(120).optional(),
    cashOnDeliveryAvailable: z.boolean().default(false).optional(),
    dimensions: dimensionsSchema,
    weight: z.number().min(0, 'Weight cannot be negative').optional(),
}).strict();

// ✅ Apply SKU check logic to both create and update
const withSkuCheck = (schema) =>
    schema.superRefine((data, ctx) => {
        const hasVariants = Array.isArray(data.variants) && data.variants.length > 0;

        if (!hasVariants && (!data.sku || data.sku.trim() === '')) {
            ctx.addIssue({
                path: ['sku'],
                code: z.ZodIssueCode.custom,
                message: 'SKU is required when no variants are provided',
            });
        }
    });

// ✅ Create Product Schema
const createProductSchema = withSkuCheck(baseProductObjectSchema);

// ✅ Update Product Schema (with id, updateVariantSchema, and partial)
const updateProductSchema = withSkuCheck(
    baseProductObjectSchema
        .extend({
            id: objectIdValidator,
            variants: z.array(updateVariantSchema).optional(),
            defaultVariant: updateVariantSchema.optional(),
        })
        .partial()
        .strict()
);


export {
    createProductSchema,
    updateProductSchema,
    createVariantSchema,
    updateVariantSchema,
    mediaSchema,
    thumbnailSchema,
};
