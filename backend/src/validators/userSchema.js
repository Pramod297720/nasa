// utils/validation/userSchemas.js or wherever you organize your schemas
import { z } from "zod";
import { objectIdValidator } from "./common.js";
import { addressSchema } from "./addressSchema.js";

export const createUserSchema = z.object({
    name: z.string().min(1, "Name is required"),
    email: z.string().email("Invalid email format"),
    phone: z.string()
        .regex(/^[0-9]{10}$/, "Phone must be a valid 10-digit number")
        .optional(),
    gender: z.enum(["male", "female", "other"]).optional(),
    dateOfBirth: z.string()
        .refine((val) => !isNaN(Date.parse(val)), "Invalid date format")
        .optional(),
    addresses: z.array(addressSchema).optional(),
    role: z.enum(["admin", "vendor_user", "customer"]).default("customer").optional(),
    password: z.string().min(6, "Password must be at least 6 characters long").optional(),
    vendorId: objectIdValidator.optional(),
    panNumber: z.string().regex(/^\d{9}$/, "PAN number must be 9 digits").optional(),
});

export const updateUserSchema = z.object({
    name: z.string().min(1, "Name is required").optional(),
    phone: z
        .string()
        .regex(/^[0-9]{10}$/, "Phone must be a valid 10-digit number")
        .optional(),
    email: z.string().email("Invalid email format").optional(),
    gender: z.enum(["male", "female", "other"]).optional(),
    dateOfBirth: z
        .string()
        .refine(
            (val) => !isNaN(Date.parse(val)),
            "Invalid date format"
        )
        .optional(),
    addresses: z.array(addressSchema).optional(),
    panNumber: z.string().regex(/^\d{9}$/, "PAN number must be 9 digits").optional(),
    status: z.enum(["active", "inactive"]).optional(),
});

