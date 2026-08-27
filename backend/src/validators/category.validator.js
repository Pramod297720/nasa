
import { z } from "zod";


const categoryZ = z.object({
    name: z.string().trim().min(1, "Name is required"),

    image: z.object({
        url: z.string().trim().url("Image URL must be valid").optional(),
        publicId: z.string().trim().optional(),
        resourceType: z.enum(["image"]).default("image"),
        altText: z.string().trim().optional(),
    }).partial().optional(),

    status: z.enum(["active", "inactive"]).default("inactive"),
});

export { categoryZ };
