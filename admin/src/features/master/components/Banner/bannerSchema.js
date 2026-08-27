// bannerSchema.js
import { z } from "zod";

export const bannerSchema = z.object({
  title: z
    .string()
    .min(1, "Title is required")
    .max(150, "Title cannot exceed 150 characters"),

  subtitle: z.string().optional(),

  description: z.string().optional(),

  desktopImage: z
    .string()
    .url("Desktop image must be a valid URL"),

  mobileImage: z
    .string()
    .url("Mobile image must be a valid URL")
    .optional()
    .or(z.literal("")),

  buttonText: z.string().optional(),

  buttonLink: z
    .string()
    .url("Button link must be a valid URL")
    .optional()
    .or(z.literal("")),

  position: z
    .enum([
      "home_hero",
      "home_secondary",
      "category",
      "promotion",
    ])
    .optional(),

  displayOrder: z
    .number({
      invalid_type_error: "Display order must be a number",
    })
    .min(0, "Display order cannot be negative")
    .optional(),

  isActive: z.boolean().default(true),

  autoplayEnabled: z.boolean().default(true),

  autoplayDelay: z
    .number({ invalid_type_error: "Autoplay delay must be a number" })
    .int()
    .min(2000, "Autoplay delay must be at least 2 seconds")
    .max(30000, "Autoplay delay cannot exceed 30 seconds")
    .default(5000),

  startDate: z.string().optional(),

  endDate: z.string().optional(),
});

export const updateBannerSchema = bannerSchema.partial();

export default bannerSchema;
