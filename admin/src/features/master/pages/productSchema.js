//productSchema.js
import { z } from "zod";


const objectIdValidator = z
    .string()
    .regex(/^[a-f\d]{24}$/i, { message: 'Invalid ObjectId format' });


const mediaSchema = z.object({
    url: z.string().url(),
    publicId: z.string().trim().optional(),
    altText: z.string().trim().optional(),
    thumbnail: z.object({
        imageUrl: z.string().url().optional(),
        publicId: z.string().trim().optional(),
        altText: z.string().trim().optional(),
    }).optional(),
    resourceType: z.enum(['image', 'video']).default('image').optional(),
    isThumbnail: z.boolean().default(false).optional(),
});


// Thumbnail schema
const thumbnailSchema = z.object({
    url: z.string().trim().url("Invalid thumbnail URL").nonempty("Thumbnail URL is required"),
    publicId: z.string().trim().optional(),
    altText: z.string().trim().optional(),
    resourceType: z.enum(["image"]).default("image").optional(),
}).strict();

// Variant schema for create/update
const baseVariantSchema = z.object({
    name: z.string().min(1, "Name is required").max(255),
    quantity: z.number().min(0),
    price: z.number().min(0),
    uomId: objectIdValidator,
    offerPrice: z.number().min(0).optional(),
    medias: z.array(mediaSchema).optional().refine(
        arr => !arr || arr.length === 0 || arr.every(media => media.url),
        { message: "Each image must have an imageUrl" }
    ),
    thumbnail: mediaSchema.optional(),
    productId: objectIdValidator.optional().nullable(),
    variantTypeId: objectIdValidator,
    status: z.enum(["active", "inactive"]).default("active"),
    isDefaultVariant: z.boolean().default(false).optional(),
    dimensions: z.object({
        length: z.number().min(0).optional(),
        width: z.number().min(0).optional(),
        height: z.number().min(0).optional(),
    }).optional(),
    weight: z.number().min(0).optional(),
});

const createVariantSchema = baseVariantSchema;
const updateVariantSchema = baseVariantSchema.extend({ id: objectIdValidator }).partial();

const combinedVariantSchema = z.discriminatedUnion("mode", [
    z.object({ mode: z.literal("create"), variants: z.array(createVariantSchema) }),
    z.object({ mode: z.literal("update"), variants: z.array(updateVariantSchema) }),
]);

// Base Product Schema
const baseProductSchema = z.object({
    name: z.string().trim().nonempty("Name is required"),
    description: z.string().trim().optional(),
    shortDescription: z.string().max(100).trim().optional(),
    sku: z.string().trim().nonempty("SKU is required"),
    status: z.enum(["active", "inactive"]).default("active"),
    quantity: z.number().min(0).default(0),
    price: z.number().min(0),
    comparePrice: z.number().min(0).optional(),
    subCategoryId: objectIdValidator,
    brandId: objectIdValidator.optional(),
    vendorId: objectIdValidator.optional(),
    uomId: objectIdValidator.optional().nullable(),
    // defaultVariant: objectIdValidator.optional().nullable(),
    medias: z.array(mediaSchema).optional(),
    thumbnailImage: thumbnailSchema.optional().nullable(),
    tags: z.array(z.string().trim().nonempty("Tag cannot be empty")).optional(),
    location: z.string().trim().optional(),
    returnPolicy: z.enum(["no return", "returnable", "exchangeable"]).default("no return"),
    dimensions: z.object({
        length: z.number().min(0).optional(),
        width: z.number().min(0).optional(),
        height: z.number().min(0).optional(),
    }).optional(),
    weight: z.number().min(0).optional(),
    isSecondHand: z.boolean().default(false).optional(),
});

// 🔁 Combined Schema with mode
export const productFormSchema = z
    .object({
        mode: z.enum(["create", "update"]),
    })
    .merge(baseProductSchema)
    .merge(
        z.object({
            variants: z.array(z.union([createVariantSchema, updateVariantSchema])).optional(),
        })
    )
    .superRefine((data, ctx) => {


        if (data.mode === "update" && data.variants) {
            for (let i = 0; i < data.variants.length; i++) {
                if (!("id" in data.variants[i])) {
                    ctx.addIssue({
                        path: ["variants", i, "id"],
                        code: z.ZodIssueCode.custom,
                        message: "Variant id is required when updating",
                    });
                }
            }
        }
    });
