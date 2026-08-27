import { objectIdValidator } from './common.js';
import { z } from "zod";
const brandSchema = z.object({
    name: z.string().min(1, "Name is required"),
    logo: z.object({
        url: z.string().url("Invalid logo URL").optional(),
        publicId: z.string().trim().optional(),
        resourceType: z.enum(["image"]).default("image").optional(),
        altText: z.string().trim().optional(),
    }).optional(),
    description: z.string().optional(),
    phone: z.string().min(1, "Phone number is required"),
    email: z.string().email("Invalid email format").optional(),
    status: z.enum(["active", "inactive"]).default("active"),
});

// Brand update schema
export const createBrandSchema = brandSchema;
export const updateBrandSchema = brandSchema.partial().extend({
    id: objectIdValidator,
}).strict();

