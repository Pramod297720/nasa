// uomSchema.js
import { z } from "zod";

export const uomSchema = z.object({
  code: z.string().min(1, "Code is required").max(50, "Code must be at most 50 characters"),
  name: z.string().min(1, "Name is required").max(255, "Name must be at most 255 characters"),
  symbol: z.string().min(1, "Symbol is required").max(10, "Symbol must be at most 10 characters"),
  uomType: z.enum(["weight", "volume", "count", "bundle"]),
  status: z.enum(["active", "inactive"]).default("active"),
});
