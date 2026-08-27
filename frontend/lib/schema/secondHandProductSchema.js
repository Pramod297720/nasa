import { z } from "zod";

const objectIdValidator = z
    .string()
    .regex(/^[a-f\d]{24}$/i, { message: "Invalid ObjectId format" });

const mediaSchema = z.object({
    url: z.string().url(),
    publicId: z.string().trim().optional(),
    altText: z.string().trim().optional(),
    thumbnail: z
        .object({
            imageUrl: z.string().url().optional(),
            publicId: z.string().trim().optional(),
            altText: z.string().trim().optional(),
        })
        .optional(),
    resourceType: z.enum(["image", "video"]).default("image").optional(),
    isThumbnail: z.boolean().default(false).optional(),
});

const thumbnailSchema = z.object({
    url: z
        .string()
        .trim()
        .url("Invalid thumbnail URL")
        .nonempty("Thumbnail URL is required"),
    publicId: z.string().trim().optional(),
    altText: z.string().trim().optional(),
    resourceType: z.enum(["image"]).default("image").optional(),
}).strict();

const baseSecondHandVariantSchema = z.object({
    name: z
        .string()
        .nonempty("Name is required")
        .min(3)
        .max(255),
    quantity: z.number().min(0).max(99999999).default(1),
    price: z.number().min(0).max(99999999).default(0),
    uomId: objectIdValidator.optional(),
    medias: z.array(mediaSchema).optional(),
    thumbnail: mediaSchema.optional(),
    status: z.enum(["active", "inactive"]).default("active"),
    isDefaultVariant: z.boolean().default(false),
});

const createSecondHandVariantSchema = baseSecondHandVariantSchema;
const updateSecondHandVariantSchema = baseSecondHandVariantSchema
    .extend({ id: objectIdValidator })
    .partial();

const secondHandProductFormSchema = z
    .object({
        mode: z.enum(["create", "update"]),
    })
    .merge(
        z.object({
            name: z.string().trim().nonempty("Name is required").min(3).max(255),
            description: z.string().trim().optional(),
            shortDescription: z.string().max(100).trim().optional(),
            status: z.enum(["active", "inactive"]).default("active"),
            userId: objectIdValidator.optional(),
            condition: z
                .enum(["like new", "good", "fair", "poor"]),
            usedDuration: z.string().trim().optional(),
            purchaseDate: z.date().optional(),
            reasonForSelling: z.string().trim().optional(),
            isFeatured: z.boolean().default(false),
            categoryIds: z.array(objectIdValidator).min(1, "At least one category is required"),
            subCategoryIds: z
                .array(objectIdValidator)
                .min(1, "At least one sub-category is required"),
            medias: z.array(mediaSchema).optional(),
            thumbnailImage: thumbnailSchema.optional().nullable(),
            tags: z.array(z.string().trim().nonempty("Tag cannot be empty")).optional(),
            location: z.string().trim().optional(),
            returnPolicy: z.enum(["no return", "returnable", "exchangeable"]).default(
                "no return"
            ),
            dimensions: z
                .object({
                    length: z.number().min(0).max(99999999).optional(),
                    width: z.number().min(0).max(99999999).optional(),
                    height: z.number().min(0).max(99999999).optional(),
                })
                .optional(),
            weight: z.number().min(0).max(99999999).optional(),
            variants: z.array(z.union([createSecondHandVariantSchema, updateSecondHandVariantSchema])).optional(),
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

export { secondHandProductFormSchema };
