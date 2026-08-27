// uomSchema.js
import { z } from "zod";

export const brandSchema = z.object({
  name: z.string().min(3, "Name is required").max(255, "Name cannot exceed 255 characters"),
  logo: z.object({
    url: z.string().url("Invalid logo URL").optional(),
    publicId: z.string().trim().optional(),
    resourceType: z.enum(["image"]).default("image").optional(),
    altText: z.string().trim().optional(),
  }).optional().nullable(),
  description: z.string().optional(),
  phone: z.string().min(1, "Phone number is required"),
  email: z.string().email("Invalid email format").optional(),
  status: z.enum(["active", "inactive"]).default("active"),
});