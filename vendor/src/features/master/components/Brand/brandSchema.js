// uomSchema.js
import { z } from "zod";

export const brandSchema = z.object({
  name: z.string().min(3, "Name is required").max(255, "Name must be at most 255 characters"),
  logo: z.object({
    url: z.string().url("Invalid logo URL").optional(),
    publicId: z.string().trim().optional(),
    resourceType: z.enum(["image"]).default("image").optional(),
    altText: z.string().trim().optional(),
  }).optional(),
  description: z.string().optional().max(1000, "Description must be at most 1000 characters"),
  phone: z.string().min(10, "Phone number must be at least 10 digits").max(15, "Phone number must be at most 15 digits"),
  email: z.string().email("Invalid email format").min(3, "Email must be at least 3 characters").max(255, "Email must be at most 255 characters").optional(),
  status: z.enum(["active", "inactive"]).default("active"),
});