// uomSchema.js
import { z } from "zod";

export const variantTypeSchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  description: z.string().max(250).optional(),
  status: z.enum(["active", "inactive"]).default("active"),
});
