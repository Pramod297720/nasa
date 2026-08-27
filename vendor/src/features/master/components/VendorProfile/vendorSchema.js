// vendorSchema.js
import { BUSINESSTYPEENUM, COMPANYTYPEENUM } from "@/utils/constants";
import { z } from "zod";

const objectIdValidator = z
  .string()
  .regex(/^[a-f\d]{24}$/i, { message: "Invalid ObjectId format" });

// Base vendor schema - only essential fields required
export const baseVendorSchema = z.object({
  vendorName: z.string().min(1, "Vendor name is required").max(255),
  vendorEmail: z.string().email("Invalid email format").max(255),
  vendorPhone: z.string().max(15).optional(),
});

// Full update schema - all fields optional for progressive onboarding
export const updateVendorSchema = z.object({
  // Basic Info (can be saved anytime)
  vendorName: z.string().min(1, "Vendor name is required").max(255).optional(),
  vendorEmail: z.string().email("Invalid email format").max(255).optional(),
  vendorPhone: z.string().max(15).optional(),

  // Company Details (optional during onboarding)
  companyType: z.preprocess(
    (val) => (val === "" ? undefined : val),
    z.enum(COMPANYTYPEENUM).optional()
  ),
  businessType: z.preprocess(
    (val) => (val === "" ? undefined : val),
    z.enum(BUSINESSTYPEENUM).optional()
  ),
  registrationDate: z.preprocess((val) => {
    if (val === "" || val === undefined || val === null) return undefined;
    if (val instanceof Date) return val;
    if (typeof val === "string") return new Date(val);
    return val;
  }, z.date().optional().nullable()),
  panVatNo: z.preprocess(
    (val) => (val === "" ? undefined : val),
    z.string()
      .regex(/^\d{9}$/, "PAN/VAT number must be 9 digits")
      .optional()
  ),

  // Proprietor Details (optional during onboarding)
  proprietorName: z.string().max(255).optional(),
  proprietorEmail: z.preprocess(
    (val) => (val === "" ? undefined : val),
    z.string().email("Invalid proprietor email format").max(255).optional()
  ),
  proprietorPhone: z.string().max(15).optional(),

  // Images (optional)
  proprietorSignature: z
    .object({
      url: z.string().url("Invalid URL format"),
      publicId: z.string().trim().optional(),
      resourceType: z.enum(["image"]).default("image"),
      altText: z.string().trim().optional(),
    })
    .optional()
    .nullable(),

  vendorLogo: z
    .object({
      url: z.string().url("Invalid URL format"),
      publicId: z.string().trim().optional(),
      resourceType: z.enum(["image"]).default("image"),
      altText: z.string().trim().optional(),
    })
    .optional()
    .nullable(),

  shopCompanyImage: z
    .object({
      url: z.string().url("Invalid URL format"),
      publicId: z.string().trim().optional(),
      resourceType: z.enum(["image"]).default("image"),
      altText: z.string().trim().optional(),
    })
    .optional()
    .nullable(),

  // Bank Details (optional)
  bankName: z.string().max(255).optional(),
  accountNumber: z.string().max(50).optional(),
  accountHolderName: z.string().max(255).optional(),

  // Payment QR (optional)
  paymentQR: z
    .object({
      url: z.string().url("Invalid URL format"),
      publicId: z.string().trim().optional(),
      resourceType: z.enum(["image"]).default("image"),
      altText: z.string().trim().optional(),
    })
    .optional()
    .nullable(),


  // Registered Address (optional) - use dropdown IDs for province/district/municipality
  registeredAddress: z
    .object({
      province:
        z.preprocess(
          (val) => (val === "" ? undefined : val),
          objectIdValidator.optional().nullable()
        )
      , district: z.preprocess(
        (val) => (val === "" ? undefined : val),
        objectIdValidator.optional().nullable()
      ),
      municipality: z.preprocess(
        (val) => (val === "" ? undefined : val),
        objectIdValidator.optional().nullable()
      ),

      // user-typed fields
      type: z.enum(["home", "office", "billing", "other"]),
      landmark: z.string().trim().min(1, "Landmark is required").max(200),
      area: z.string().trim().min(1, "Area is required"),
      postalCode: z.string().optional().nullable(),

    })
    .optional().nullable(),

  // Physical Address (optional) - same shape as registered
  physicalAddress: z
    .object({
      province: z.preprocess(
        (val) => (val === "" ? undefined : val),
        objectIdValidator.optional().nullable()
      ),
      district: z.preprocess(
        (val) => (val === "" ? undefined : val),
        objectIdValidator.optional().nullable()
      ),
      municipality: z.preprocess(
        (val) => (val === "" ? undefined : val),
        objectIdValidator.optional().nullable()
      ),

      // user-typed fields
      type: z.enum(["home", "office", "billing", "other"]),
      landmark: z.string().trim().min(1, "Landmark is required").max(200),
      area: z.string().trim().min(1, "Area is required"),
      postalCode: z.string().optional(),

    })
    .optional()
    .nullable(),


  // Documents (optional)
  documents: z
    .array(
      z.object({
        url: z.string().url("Invalid URL format"),
        publicId: z.string().min(1, "Public ID is required"),
        type: z.enum([
          "PAN/VAT",
          "REGISTRATION_CERTIFICATE",
          "PROPRIETOR_ID_OR_OWNERSHIP_PROOF",
          "ACCOUNT_MANAGER_ID",
          "Other",
        ]),
        verified: z.boolean().default(false),
        resourceType: z.enum(["raw", "image", "video"]).default("raw"),
        createdAt: z.union([z.string(), z.date()]).optional(),
        verifiedAt: z.union([z.string(), z.date()]).optional().nullable(),
        rejectedAt: z.union([z.string(), z.date()]).optional().nullable(),
        rejectionReason: z.string().optional().nullable(),
        name: z.string().optional(),
        altText: z.string().optional(),
      })
    )
    .optional(),

  // Account Manager (optional for updates)
  accountManager: objectIdValidator.optional(),
  accountManagerName: z.string().max(255).optional(),

  // Status & Settings
  status: z.enum(["active", "inactive"]).optional(),
  deliveryOptions: z.enum(["vendor", "platform"]).optional(),
  termsAndConditionsAccepted: z.boolean().optional(),
});

// Strict profile completion schema - validates ONLY when trying to mark profile as complete
export const profileCompletionSchema = z.object({
  // Required fields for profile completion
  vendorName: z.string().min(1, "Vendor name is required"),
  vendorEmail: z.string().email("Valid email is required"),

  // Proprietor details required
  proprietorName: z.string().min(1, "Proprietor name is required for profile completion"),
  proprietorEmail: z.string().email("Valid proprietor email is required for profile completion"),
  proprietorPhone: z.string().min(10, "Valid proprietor phone is required for profile completion"),

  // Business details required
  companyType: z.enum(COMPANYTYPEENUM, {
    required_error: "Company type is required for profile completion"
  }),
  businessType: z.enum(BUSINESSTYPEENUM, {
    required_error: "Business type is required for profile completion"
  }),
  panVatNo: z.string().regex(/^\d{9}$/, "Valid PAN/VAT number is required for profile completion"),

  // Terms must be accepted
  termsAndConditionsAccepted: z.literal(true, {
    errorMap: () => ({ message: "You must accept terms and conditions" })
  }),

  // At least one approved document
  hasApprovedDocument: z.literal(true, {
    errorMap: () => ({ message: "At least one document must be uploaded and approved" })
  }),

  // Logo OR signature required
  hasLogoOrSignature: z.literal(true, {
    errorMap: () => ({ message: "Either vendor logo or proprietor signature is required" })
  }),
});

// Helper function to check which fields are missing for profile completion
export function getProfileCompletionStatus(vendorData) {
  const missingFields = [];
  let completedFields = 0;

  // Define all required fields with their validation logic
  const requiredFields = [
    {
      name: "Vendor name",
      check: () => !!vendorData.vendorName,
    },
    {
      name: "Vendor email",
      check: () => !!vendorData.vendorEmail,
    },
    {
      name: "Proprietor name",
      check: () => !!vendorData.proprietorName,
    },
    {
      name: "Proprietor email",
      check: () => !!vendorData.proprietorEmail,
    },
    {
      name: "Proprietor phone",
      check: () => !!vendorData.proprietorPhone,
    },
    {
      name: "Company type",
      check: () => !!vendorData.companyType,
    },
    {
      name: "Business type",
      check: () => !!vendorData.businessType,
    },
    {
      name: "PAN/VAT number",
      check: () => !!vendorData.panVatNo,
    },
    {
      name: "Approved document",
      check: () => vendorData.documents?.some(doc => doc.verified === true),
    },
    {
      name: "Vendor logo or proprietor signature",
      check: () => !!(vendorData.vendorLogo?.url || vendorData.proprietorSignature?.url),
    },
    {
      name: "Terms and conditions acceptance",
      check: () => vendorData.termsAndConditionsAccepted === true,
    },
    {
      name: "Vendor email verification",
      check: () => !!vendorData.verifiedDate,
    }
  ];

  // Check each field
  requiredFields.forEach(field => {
    if (field.check()) {
      completedFields++;
    } else {
      missingFields.push(field.name);
    }
  });

  const totalRequiredFields = requiredFields.length;
  const completionPercentage = Math.round((completedFields / totalRequiredFields) * 100);
  const isComplete = missingFields.length === 0;

  console.log("vendorData:", vendorData);
  console.log("Completed Fields:", completedFields);
  console.log("Total Required Fields:", totalRequiredFields);
  console.log("Missing Fields:", missingFields);

  return {
    isComplete,
    missingFields,
    completionPercentage,
    completedFields,
    totalRequiredFields
  };
}
// Helper to validate only the fields being submitted
export function validateVendorUpdate(data) {
  return updateVendorSchema.safeParse(data);
}

// Helper to check if vendor can mark profile as complete
export function canCompleteProfile(vendorData) {
  const hasApprovedDoc = vendorData.documents?.some(doc => doc.verified === true);
  const hasLogo = vendorData.vendorLogo?.url;
  const hasSignature = vendorData.proprietorSignature?.url;

  const completionData = {
    vendorName: vendorData.vendorName,
    vendorEmail: vendorData.vendorEmail,
    proprietorName: vendorData.proprietorName,
    proprietorEmail: vendorData.proprietorEmail,
    proprietorPhone: vendorData.proprietorPhone,
    companyType: vendorData.companyType,
    businessType: vendorData.businessType,
    panVatNo: vendorData.panVatNo,
    termsAndConditionsAccepted: vendorData.termsAndConditionsAccepted,
    hasApprovedDocument: hasApprovedDoc,
    hasLogoOrSignature: hasLogo || hasSignature,
  };

  return profileCompletionSchema.safeParse(completionData);
}

