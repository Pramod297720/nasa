import { z } from "zod";

const areaMax = 120;
const landmarkMax = 200;
const postalCodeMax = 20;

export const objectIdValidator = z
    .string()
    .regex(/^[a-f\d]{24}$/i, { message: "Invalid ObjectId format" });

export const addressSchema = z.object({
    _id: objectIdValidator.optional(),
    type: z.string().trim().min(1, "Address type is required").max(40),

    province: objectIdValidator,
    district: objectIdValidator,
    municipality: objectIdValidator,
    landmark: z.string().trim().min(1, "Landmark is required").max(landmarkMax, "Landmark too long"),
    area: z.string().trim().min(1, "Area is required").max(areaMax),
    postalCode: z.string().max(postalCodeMax).optional(),

});

export const addressFormSchema = z.object({
    _id: z.string().optional(),
    type: z.string().trim().min(1, "Address type is required").max(40),

    province: z.string().min(1, "Province is required"),
    district: z.string().min(1, "District is required"),
    municipality: z.string().min(1, "Municipality is required"),
    area: z.string().trim().min(1, "Area is required").max(areaMax),
    landmark: z.string().trim().min(1, "Landmark is required").max(landmarkMax, "Landmark too long"),
    postalCode: z.string().max(postalCodeMax).optional(),

});

export const addressUpdateSchema = addressFormSchema.partial();

export const addressArraySchema = z.array(addressFormSchema).optional();

export const getEmptyAddress = (type = "home") => ({
    type,
    province: "",
    district: "",
    municipality: "",
    area: "",
    landmark: "",
    postalCode: "",
});

export default addressSchema;
