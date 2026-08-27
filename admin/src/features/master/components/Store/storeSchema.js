// uomSchema.js
import { z } from "zod";

export const storeSchema = z.object({
  name: z.string().min(1, "Name is required"),
  address: z.string().min(1, "Address is required"),
  panNumber: z.string().min(1, "PAN number is required"),
  documents: z.array(
    z.object({
      type: z.enum(['businessLicense', 'pan', 'taxRegistration', 'other']).default('other'),
      // url: z.string().url("Invalid document URL").optional(),
      publicId: z.string().trim().optional(),
      resourceType: z.enum(["image", "raw"]).default("image").optional(),
    })
  ),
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