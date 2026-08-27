import { z } from "zod";
import { objectIdValidator } from "./common.js";

const required = ["type", "province", "district", "municipality", "area", "landmark"];
const fieldMaxLengths = {
  area: 120,
  landmark: 200,
  postalCode: 20,
};
const optionalString = (name, max) => required.includes(name)
  ? z.string().trim().min(1, `${name} is required`).max(max)
  : z.string().trim().max(max).optional();

/** Zod adapter for the shared address contract. */
export const addressSchema = z.object({
  _id: objectIdValidator.optional(),
  type: z.string().trim().min(1, "Address type is required").max(40),
  fullName: z.string().trim().max(120).optional(),
  phone: z.string().regex(/^\d{10}$/, "Phone must be a valid 10-digit number").optional(),
  province: objectIdValidator,
  district: objectIdValidator,
  municipality: objectIdValidator,
  area: optionalString("area", fieldMaxLengths.area),
  landmark: optionalString("landmark", fieldMaxLengths.landmark),
  postalCode: optionalString("postalCode", fieldMaxLengths.postalCode),
}).strict();
