// uomSchema.js
import { z } from "zod";

export const posterSchema = z.object({
  name: z.string().min(1, "Name is required").max(255),
  description: z.string().max(1000, "Description must be at most 1000 characters").optional(),
  image: z.object({
    url: z.string().url("Invalid URL").optional(),
    publicId: z.string().optional(),
    altText: z.string().max(255, "Alt text must be at most 255 characters").optional(),
    resourceType: z.enum(["image"]).default("image"),
  }).optional(),
  status: z.enum(["active", "inactive"]).default("active"),
});
