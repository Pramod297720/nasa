import { z } from "zod";

export const brandZ = z.object({
    name: z.string().trim().min(1, "Name is required"),

    logo: z
        .object({
            url: z.string().trim().url({ message: "Logo URL must be valid" }).optional(),
            publicId: z.string().trim().optional(),
            resourceType: z.enum(["image"]).default("image"),
            altText: z.string().trim().optional(),
        })
        .partial()
        .optional(),

    description: z.string().trim().optional(),

    phone: z
        .string()
        .trim()
        .transform((v) => v.replace(/\D/g, ""))
        .regex(/^\d{10}$/, { message: "Phone must be exactly 10 digits" }),

    email: z.string().trim().email().optional(),

    status: z.enum(["active", "inactive"]).default("active"),
});

