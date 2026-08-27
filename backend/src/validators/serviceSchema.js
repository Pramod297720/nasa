
import { z } from 'zod';
import { objectIdValidator } from './common.js';

const mediaSchema = z.object({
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

const ratingSchema = z.object({
    averageRating: z.number().min(0).max(5).default(0).optional(),
    totalRating: z.number().min(0).default(0).optional(),
}).optional();

const baseServiceObjectSchema = z.object({
    name: z.string().trim().nonempty('Service name is required'),
    slug: z.string().trim().optional().nullable(),
    description: z.string().trim().optional(),
    shortDescription: z.string().trim().optional(),
    serviceCategory: objectIdValidator,
    serviceSubCategory: objectIdValidator,
    vendor: objectIdValidator,
    price: z.number().min(0, 'Price cannot be negative'),
    comparePrice: z.number().min(0).optional(),
    pricingUnit: z.enum(['per_hour', 'per_day', 'per_job', 'per_unit']).default('per_job').optional(),
    medias: z.array(mediaSchema).optional(),
    thumbnailImage: thumbnailSchema.optional().nullable(),
    status: z.enum(['active', 'inactive']).default('active').optional(),
    tags: z.array(z.string().trim().nonempty('Tag cannot be empty')).optional(),
    rating: ratingSchema,
    location: z.string().trim().optional(),
    isFeatured: z.boolean().default(false).optional(),
}).strict();


// Create Service Schema
const createServiceSchema = baseServiceObjectSchema;

// Update Service Schema
const updateServiceSchema = baseServiceObjectSchema.extend({
    id: objectIdValidator,
}).partial().strict();


export {
    createServiceSchema,
    updateServiceSchema,
    mediaSchema,
    thumbnailSchema,
};
