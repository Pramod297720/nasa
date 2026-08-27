// /validators/common.js
import { z } from "zod";
import mongoose from "mongoose";

export const objectIdValidator = z.string().refine(
    (val) => mongoose.Types.ObjectId.isValid(val),
    { message: 'Invalid ObjectId format' }
);

export const mediaSchema = z.object({
    url: z.string().url(),
    publicId: z.string().trim().optional(),
    altText: z.string().trim().optional(),
    thumbnail: z.object({
        imageUrl: z.string().url().optional(),
        publicId: z.string().trim().optional(),
        altText: z.string().trim().optional(),
    }).optional().nullable(),
    resourceType: z.enum(['image', 'video']).default('image').optional(),
    isThumbnail: z.boolean().default(false).optional(),
});

