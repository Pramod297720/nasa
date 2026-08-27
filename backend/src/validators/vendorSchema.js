import { COMPANYTYPEENUM, BUSINESSTYPEENUM } from "../utils/constants.js";
import { objectIdValidator } from "./common.js";
import { addressSchema } from "./addressSchema.js";
import { z } from "zod";

const optionalAddressSchema = addressSchema.optional();

// Base vendor schema - minimal requirements for initial creation
const vendorSchema = z.object({
  vendorName: z.string().min(1, "Vendor name is required"),
  vendorEmail: z
    .string()
    .email("Invalid email format")
    .min(1, "Vendor email is required"),
  vendorPhone: z.string().optional(),

  verificationToken: z.string().optional(),
  verifiedDate: z.date().optional(),

  panVatNo: z.string().optional(),
  companyType: z.enum(COMPANYTYPEENUM).optional(),
  businessType: z.enum(BUSINESSTYPEENUM).optional(),

  registrationDate: z
    .string()
    .refine(
      (val) => !val || /^\d{2}-\d{2}-\d{4}$/.test(val),
      "Date must be in MM-DD-YYYY format",
    )
    .refine((val) => {
      if (!val) return true;
      const [mm, dd, yyyy] = val.split("-");
      const date = new Date(`${yyyy}-${mm}-${dd}`);
      return !isNaN(date.getTime());
    }, "Invalid date value")
    .optional(),

  // Bank Details
  bankName: z.string().optional(),
  accountNumber: z.string().optional(),
  accountHolderName: z.string().optional(),

  // ✅ Updated addresses (dropdown IDs)
  registeredAddress: optionalAddressSchema,
  physicalAddress: optionalAddressSchema,

  // Proprietor Details (optional during onboarding)
  proprietorName: z.string().optional(),
  proprietorEmail: z
    .string()
    .email("Invalid proprietor email")
    .optional()
    .or(z.literal("")),
  proprietorPhone: z.string().optional(),

  proprietorSignature: z
    .object({
      url: z.string().url("Invalid signature URL").optional(),
      publicId: z.string().optional(),
      resourceType: z.enum(["image"]).default("image").optional(),
      altText: z.string().optional(),
    })
    .optional()
    .nullable(),

  vendorLogo: z
    .object({
      url: z.string().url("Invalid logo URL").optional(),
      publicId: z.string().optional(),
      resourceType: z.enum(["image"]).default("image").optional(),
      altText: z.string().optional(),
    })
    .optional()
    .nullable(),

  shopCompanyImage: z
    .object({
      url: z.string().url("Invalid image URL").optional(),
      publicId: z.string().optional(),
      resourceType: z.enum(["image"]).default("image").optional(),
      altText: z.string().optional(),
    })
    .optional()
    .nullable(),

  accountManagerName: z.string().optional(),

  // Account Manager - can be either ID (for update) or object (for create)
  accountManager: z
    .union([
      objectIdValidator,
      z.object({
        name: z
          .string()
          .min(3, "Account manager name must be at least 3 characters"),
        email: z.string().email("Invalid account manager email format"),
        phone: z
          .string()
          .min(10, "Phone number must be at least 10 digits")
          .max(15, "Phone number must be at most 15 digits"),
        password: z.string().min(6, "Password must be at least 6 characters"),
      }),
    ])
    .optional(),

  vendorUsers: z.array(objectIdValidator).optional(),
  status: z.enum(["active", "inactive"]).default("inactive"),
  termsAndConditionsAccepted: z.boolean().default(false),

  // Payment QR
  paymentQR: z
    .object({
      url: z.string().url("Invalid QR URL").optional(),
      publicId: z.string().optional(),
      resourceType: z.enum(["image"]).default("image").optional(),
      altText: z.string().optional(),
    })
    .optional()
    .nullable(),

  deliveryOptions: z.enum(["vendor", "platform"], {
    required_error: "Delivery option is required",
  }),

  // Documents
  documents: z
    .array(
      z.object({
        url: z
          .string()
          .url("Invalid document URL")
          .min(1, "Document URL is required"),
        type: z.enum([
          "PAN/VAT",
          "REGISTRATION_CERTIFICATE",
          "PROPRIETOR_ID_OR_OWNERSHIP_PROOF",
          "ACCOUNT_MANAGER_ID",
          "Other",
        ]),
        publicId: z.string().min(1, "Document publicId is required"),
        verified: z.boolean().default(false),
        resourceType: z.string().default("raw"),
        createdAt: z.coerce.date().default(() => new Date()),
        verifiedAt: z.coerce.date().optional().nullable(),
        rejectedAt: z.coerce.date().optional().nullable(),
        rejectionReason: z.string().optional().nullable(),
        name: z.string().optional(),
        altText: z.string().optional(),
      }),
    )
    .optional(),
});

// Create vendor schema - requires account manager object
export const createVendorSchema = vendorSchema.extend({
  accountManager: z.object(
    {
      name: z
        .string()
        .min(3, "Account manager name must be at least 3 characters"),
      email: z.string().email("Invalid account manager email format"),
      phone: z.string().min(10).max(15),
      password: z.string().min(6, "Password must be at least 6 characters"),
    },
    { required_error: "Account manager is required for new vendors" },
  ),
});

// Update vendor schema - accountManager only ID, everything else optional
export const updateVendorSchema = vendorSchema
  .partial()
  .extend({
    id: objectIdValidator,
    accountManager: objectIdValidator.optional(),
  })
  .strict();

// Profile completion validation - stricter requirements
export const profileCompletionSchema = z.object({
  hasApprovedDocument: z.boolean().refine((val) => val === true, {
    message: "At least one document must be uploaded and approved",
  }),

  proprietorName: z.string().min(1, "Proprietor name is required"),
  proprietorEmail: z
    .string()
    .email("Valid proprietor email is required")
    .min(1, "Proprietor email is required"),
  proprietorPhone: z.string().min(10, "Valid proprietor phone is required"),

  hasLogoOrSignature: z.boolean().refine((val) => val === true, {
    message: "Either vendor logo or proprietor signature is required",
  }),

  termsAndConditionsAccepted: z.boolean().refine((val) => val === true, {
    message: "Terms and conditions must be accepted",
  }),

  companyType: z.enum(COMPANYTYPEENUM, {
    required_error: "Company type is required",
  }),
  businessType: z.enum(BUSINESSTYPEENUM, {
    required_error: "Business type is required",
  }),
  panVatNo: z.string().min(1, "PAN/VAT number is required"),
});
