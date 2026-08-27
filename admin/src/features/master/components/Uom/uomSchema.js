// uomSchema.js
import { z } from "zod";

export const uomSchema = z.object({
  code: z.string().min(1, "Code is required").max(50, "Code cannot exceed 50 characters"),
  name: z.string().min(1, "Name is required").max(255, "Name cannot exceed 255 characters"),
  symbol: z.string().min(1, "Symbol is required").max(10, "Symbol cannot exceed 10 characters"),
  uomType: z.enum(["weight", "volume", "count", "bundle"]),
  status: z.enum(["active", "inactive"]).default("active"),
});
