// import { z } from "zod";


// const objectIdValidator = z
//     .string()
//     .regex(/^[a-f\d]{24}$/i, { message: 'Invalid ObjectId format' });


// const mediaSchema = z.object({
//     url: z.string().url(),
//     publicId: z.string().trim().optional(),
//     altText: z.string().trim().optional(),
//     thumbnail: z.object({
//         imageUrl: z.string().url().optional(),
//         publicId: z.string().trim().optional(),
//         altText: z.string().trim().optional(),
//     }).optional(),
//     resourceType: z.enum(['image', 'video']).default('image').optional(),
//     isThumbnail: z.boolean().default(false).optional(),
// });


// // Thumbnail schema
// const thumbnailSchema = z.object({
//     url: z.string().trim().url("Invalid thumbnail URL").nonempty("Thumbnail URL is required"),
//     publicId: z.string().trim().optional(),
//     altText: z.string().trim().optional(),
//     resourceType: z.enum(["image"]).default("image").optional(),
// }).strict();

// // Variant schema for create/update
// const baseVariantSchema = z.object({
//     name: z.string().nonempty("Name is required").min(3, "Name must be at least 3 characters long").max(255, "Name must be at most 255 characters long"),
//     quantity: z.number().min(0, "Quantity must be at least 0").max(99999999, "Quantity must be at most 99999999").default(0),
//     price: z.number().min(0, "Price must be at least 0").max(99999999, "Price must be at most 99999999").default(0),
//     uomId: objectIdValidator,
//     comparePrice: z.number().min(0, "Compare Price must be at least 0").max(99999999, "Compare Price must be at most 99999999").optional(),
//     medias: z.array(mediaSchema).optional().refine(
//         arr => !arr || arr.length === 0 || arr.every(media => media.url),
//         { message: "Each image must have an imageUrl" }
//     ),
//     thumbnail: mediaSchema.optional(),
//     productId: objectIdValidator.optional().nullable(),
//     variantTypeId: objectIdValidator,
//     status: z.enum(["active", "inactive"]).default("active"),
//     isDefaultVariant: z.boolean().default(false).optional(),
//     dimensions: z.object({
//         length: z.number().min(0, "Length must be at least 0").max(99999999, "Length must be at most 99999999").optional(),
//         width: z.number().min(0, "Width must be at least 0").max(99999999, "Width must be at most 99999999").optional(),
//         height: z.number().min(0, "Height must be at least 0").max(99999999, "Height must be at most 99999999").optional(),
//     }).optional(),
//     weight: z.number().min(0, "Weight must be at least 0").max(99999999, "Weight must be at most 99999999").optional(),
// });

// const createVariantSchema = baseVariantSchema;
// const updateVariantSchema = baseVariantSchema.extend({ id: objectIdValidator }).partial();

// const combinedVariantSchema = z.discriminatedUnion("mode", [
//     z.object({ mode: z.literal("create"), variants: z.array(createVariantSchema) }),
//     z.object({ mode: z.literal("update"), variants: z.array(updateVariantSchema) }),
// ]);

// // Base Product Schema
// const baseProductSchema = z.object({
//     name: z.string().trim().nonempty("Name is required").min(3, "Name must be at least 3 characters long").max(255, "Name must be at most 255 characters long"),
//     description: z.string().trim().optional(),
//     shortDescription: z.string().max(100).trim().optional(),
//     sku: z.string().trim().nonempty("SKU is required").min(3, "SKU must be at least 3 characters long").max(100, "SKU must be at most 100 characters long"),

//     status: z.enum(["active", "inactive"]).default("active"),
//     quantity: z.number().min(0, "Quantity must be at least 0").max(99999999, "Quantity must be at most 99999999").default(0),
//     price: z.number().min(0, "Price must be at least 0").max(99999999, "Price must be at most 99999999").default(0),
//     comparePrice: z.number().min(0, "Compare Price must be at least 0").max(99999999, "Compare Price must be at most 99999999").optional(),
//     brandId: objectIdValidator.optional(),
//     vendorId: objectIdValidator.optional(),
//     uomId: objectIdValidator.optional().nullable(),
//     isSecondHand: z.boolean().default(false).optional(),
//     categoryIds: z.array(objectIdValidator).min(1, "At least one category is required"),
//     subCategoryIds: z.array(objectIdValidator).min(1, "At least one sub-category is required"),
//     // defaultVariant: objectIdValidator.optional().nullable(),
//     medias: z.array(mediaSchema).optional(),
//     thumbnailImage: thumbnailSchema.optional().nullable(),
//     tags: z.array(z.string().trim().nonempty("Tag cannot be empty")).optional(),
//     location: z.string().trim().optional(),
//     returnPolicy: z.enum(["no return", "returnable", "exchangeable"]).default("no return"),
//     dimensions: z.object({
//         length: z.number().min(0, "Length must be at least 0").max(99999999, "Length must be at most 99999999").optional(),
//         width: z.number().min(0, "Width must be at least 0").max(99999999, "Width must be at most 99999999").optional(),
//         height: z.number().min(0, "Height must be at least 0").max(99999999, "Height must be at most 99999999").optional(),
//     }).optional(),
//     weight: z.number().min(0, "Weight must be at least 0").max(99999999, "Weight must be at most 99999999").optional(),
// });

// // 🔁 Combined Schema with mode
// export const productFormSchema = z
//     .object({
//         mode: z.enum(["create", "update"]),
//     })
//     .merge(baseProductSchema)
//     .merge(
//         z.object({
//             variants: z.array(z.union([createVariantSchema, updateVariantSchema])).optional(),
//         })
//     )
//     .superRefine((data, ctx) => {


//         if (data.mode === "update" && data.variants) {
//             for (let i = 0; i < data.variants.length; i++) {
//                 if (!("id" in data.variants[i])) {
//                     ctx.addIssue({
//                         path: ["variants", i, "id"],
//                         code: z.ZodIssueCode.custom,
//                         message: "Variant id is required when updating",
//                     });
//                 }
//             }
//         }
//     });


//productSchema.js - Updated with categories and subCategories arrays
import { sub } from "date-fns";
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
    name: z.string().nonempty("Name is required").min(3, "Name must be at least 3 characters long").max(255, "Name must be at most 255 characters long"),
    sku: z.string().nonempty("SKU is required").min(3, "SKU must be at least 3 characters long").max(100, "SKU must be at most 100 characters long"),
    quantity: z.number().min(0, "Quantity must be at least 0").max(99999999, "Quantity must be at most 99999999").default(0),
    price: z.number().min(0, "Price must be at least 0").max(99999999, "Price must be at most 99999999").default(0),
    uomId: objectIdValidator,
    comparePrice: z.number().min(0, "Compare Price must be at least 0").max(99999999, "Compare Price must be at most 99999999").optional(),
    medias: z.array(mediaSchema).optional().nullable().refine(
        arr => !arr || arr.length === 0 || arr.every(media => media.url),
        { message: "Each media item must have a valid URL" }
    ),
    thumbnail: mediaSchema.optional(),
    productId: objectIdValidator.optional().nullable(),
    variantTypeId: objectIdValidator,
    status: z.enum(["active", "inactive"]).default("active"),
    isDefaultVariant: z.boolean().default(false).optional(),
    dimensions: z.object({
        length: z.number().min(0, "Length must be at least 0").max(99999999, "Length must be at most 99999999").optional(),
        width: z.number().min(0, "Width must be at least 0").max(99999999, "Width must be at most 99999999").optional(),
        height: z.number().min(0, "Height must be at least 0").max(99999999, "Height must be at most 99999999").optional(),
    }).optional(),
    weight: z.number().min(0, "Weight must be at least 0").max(99999999, "Weight must be at most 99999999").optional(),
});

const createVariantSchema = baseVariantSchema;
const updateVariantSchema = baseVariantSchema.extend({ id: objectIdValidator }).partial();

const combinedVariantSchema = z.discriminatedUnion("mode", [
    z.object({ mode: z.literal("create"), variants: z.array(createVariantSchema) }),
    z.object({ mode: z.literal("update"), variants: z.array(updateVariantSchema) }),
]);

// Base Product Schema
const baseProductSchema = z.object({
    name: z.string().trim().nonempty("Name is required").min(3, "Name must be at least 3 characters long").max(255, "Name must be at most 255 characters long"),
    description: z.string().trim().optional(),
    shortDescription: z.string().max(100).trim().optional(),
    sku: z.string().trim().nonempty("SKU is required").min(3, "SKU must be at least 3 characters long").max(100, "SKU must be at most 100 characters long"),
    status: z.enum(["active", "inactive"]).default("active"),
    quantity: z.number().min(0, "Quantity must be at least 0").max(99999999, "Quantity must be at most 99999999").default(0),
    price: z.number().min(0, "Price must be at least 0").max(99999999, "Price must be at most 99999999").default(0),
    comparePrice: z.number().min(0, "Compare Price must be at least 0").max(99999999, "Compare Price must be at most 99999999").optional(),
    brandId: objectIdValidator.optional(),
    vendorId: objectIdValidator.optional(),
    uomId: objectIdValidator.optional().nullable(),
    isSecondHand: z.boolean().default(false).optional(),
    isFeatured: z.boolean().default(false).optional(),
    categoryIds: z.array(objectIdValidator).min(1, "At least one category is required"),
    subCategoryIds: z.array(objectIdValidator).min(1, "At least one sub-category is required"),
    // defaultVariant: objectIdValidator.optional().nullable(),
    medias: z.array(mediaSchema).optional().nullable(),
    thumbnailImage: thumbnailSchema.optional().nullable(),
    tags: z.array(z.string().trim().nonempty("Tag cannot be empty")).optional().nullable(),
    location: z.string().trim().optional(),
    returnPolicy: z.enum(["no return", "returnable", "exchangeable"]).default("no return"),
    returnWindowDays: z.number().int().min(0).default(0).optional(),
    warrantyText: z.string().trim().max(120).optional(),
    cashOnDeliveryAvailable: z.boolean().default(false).optional(),
    dimensions: z.object({
        length: z.number().min(0, "Length must be at least 0").max(99999999, "Length must be at most 99999999").optional(),
        width: z.number().min(0, "Width must be at least 0").max(99999999, "Width must be at most 99999999").optional(),
        height: z.number().min(0, "Height must be at least 0").max(99999999, "Height must be at most 99999999").optional(),
    }).optional(),
    weight: z.number().min(0, "Weight must be at least 0").max(99999999, "Weight must be at most 99999999").optional(),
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
                if (!("sku" in data.variants[i]) && !("id" in data.variants[i])) {
                    ctx.addIssue({
                        path: ["variants", i, "id"],
                        code: z.ZodIssueCode.custom,
                        message: "Variant id is required when updating",
                    });
                }
            }
        }
    });
