
import { z } from 'zod';

// Create Review Schema
const createReviewSchema = z.object({
    user: z.string().min(1, 'User ID is required'),
    reviewable: z.string().min(1, 'Reviewable ID is required'), // Product or Service ID
    reviewableModel: z.enum(['Product', 'Service'], {
        errorMap: () => ({ message: 'Reviewable model must be either Product or Service' })
    }),
    rating: z.number()
        .min(1, 'Rating must be at least 1')
        .max(5, 'Rating must be at most 5')
        .int('Rating must be an integer'),
    comment: z.string().trim().optional()
});

// Update Review Schema (for editing existing reviews)
const updateReviewSchema = z.object({
    rating: z.number()
        .min(1, 'Rating must be at least 1')
        .max(5, 'Rating must be at most 5')
        .int('Rating must be an integer')
        .optional(),
    comment: z.string().trim().optional()
});

// Vendor Reply Schema
const vendorReplySchema = z.object({
    message: z.string().trim().min(1, 'Reply message is required')
});

// Query Filters Schema
const reviewQuerySchema = z.object({
    page: z.string().transform(val => parseInt(val)).default('1'),
    size: z.string().transform(val => parseInt(val)).default('10'),
    rating: z.string().optional(),
    reviewableModel: z.enum(['Product', 'Service']).optional(),
    reviewable: z.string().optional(),
    user: z.string().optional(),
    sortField: z.enum(['rating', 'createdAt', 'updatedAt']).default('createdAt'),
    sortOrder: z.enum(['asc', 'desc']).default('desc')
});

export {
    createReviewSchema,
    updateReviewSchema,
    vendorReplySchema,
    reviewQuerySchema
};