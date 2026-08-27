import { z } from "zod";
export const createBannerSchema = z.object({
    title: z.string().min(1).max(150),

    subtitle: z.string().optional(),

    description: z.string().optional(),

    desktopImage: z.string().url(),

    mobileImage: z.string().url().optional(),

    buttonText: z.string().optional(),

    buttonLink: z.string().optional(),

    position: z
        .enum([
            "home_hero",
            "home_secondary",
            "category",
            "promotion",
        ])
        .optional(),

    displayOrder: z.number().optional(),

    isActive: z.boolean().optional(),

    startDate: z.string().datetime().optional(),

    endDate: z.string().datetime().optional(),

    autoplayEnabled: z.boolean().optional(),

    autoplayDelay: z.number().int().min(2000).max(30000).optional(),
});

export const updateBannerSchema = createBannerSchema.partial();

export const bannerIdSchema = z.object({
    id: z.string().length(24),
});

