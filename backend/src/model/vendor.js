import mongoose from "mongoose";
import softDeleteFilter from "../plugins/softDeleteFilter.js";
import { COMPANYTYPEENUM, BUSINESSTYPEENUM } from "../utils/constants.js";
import { createAddressSchema } from "../schemas/address.schema.js";

const locationAddressSchema = createAddressSchema({ includeId: false });

const vendorSchema = new mongoose.Schema(
  {
    vendorName: { type: String, required: true },
    vendorEmail: { type: String, required: true, unique: true },
    vendorPhone: { type: String, required: false },

    verificationToken: { type: String, required: false },
    verificationTokenSentAt: { type: Date, required: false, default: null },
    verifiedDate: { type: Date, required: false, default: null },

    companyType: { type: String, enum: COMPANYTYPEENUM },
    businessType: { type: String, enum: BUSINESSTYPEENUM },

    panVatNo: { type: String, unique: true, sparse: true },
    registrationDate: { type: Date, required: false, default: null },

    // Bank Details
    bankName: { type: String, required: false },
    accountNumber: { type: String, required: false },
    accountHolderName: { type: String, required: false },

    // ✅ Registered Address (dropdown based)
    registeredAddress: locationAddressSchema,

    // ✅ Physical Address (dropdown based)
    physicalAddress: locationAddressSchema,

    accountManager: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: false,
    },

    vendorUsers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: false,
      },
    ],

    status: {
      type: String,
      enum: ["active", "inactive"],
      default: "inactive",
    },

    paymentQR: {
      url: { type: String, trim: true },
      publicId: { type: String, trim: true },
      resourceType: { type: String, enum: ["image"], default: "image" },
      altText: { type: String, trim: true },
    },

    deliveryOptions: {
      type: String,
      enum: ["vendor", "platform"],
      required: true,
      default: "platform",
    },

    markedForDeletion: { type: Boolean, default: false },
    deletionDate: { type: Date },

    shopCompanyImage: {
      url: {
        type: String,
        trim: true,
        match: /^https?:\/\/[^\s/$.?#].[^\s]*$/,
      },
      publicId: String,
      altText: String,
      resourceType: { type: String, enum: ["image"], default: "image" },
    },

    // Proprietor Details
    proprietorName: { type: String, required: false },
    proprietorEmail: { type: String, required: false },
    proprietorPhone: { type: String, required: false },
    accountManagerName: { type: String, required: false },

    proprietorSignature: {
      url: {
        type: String,
        trim: true,
        match: /^https?:\/\/[^\s/$.?#].[^\s]*$/,
      },
      publicId: String,
      altText: String,
      resourceType: { type: String, enum: ["image"], default: "image" },
    },

    vendorLogo: {
      url: {
        type: String,
        trim: true,
        match: /^https?:\/\/[^\s/$.?#].[^\s]*$/,
      },
      publicId: String,
      altText: String,
      resourceType: { type: String, enum: ["image"], default: "image" },
    },

    termsAndConditionsAccepted: {
      type: Boolean,
      required: true,
      default: false,
    },

    vendorProfileCompleted: {
      type: Boolean,
      required: true,
      default: false,
    },

    documents: [
      {
        url: { type: String, required: true },
        publicId: { type: String, required: true },
        type: {
          type: String,
          required: true,
          enum: [
            "PAN/VAT",
            "REGISTRATION_CERTIFICATE",
            "PROPRIETOR_ID_OR_OWNERSHIP_PROOF",
            "ACCOUNT_MANAGER_ID",
            "Other",
          ],
        },
        verified: { type: Boolean, default: false },
        resourceType: { type: String, required: true, default: "raw" },
        createdAt: { type: Date, default: Date.now },
        verifiedAt: { type: Date, required: false, default: null },
        rejectedAt: { type: Date, required: false, default: null },
        rejectionReason: { type: String, required: false },
      },
    ],
  },
  { timestamps: true },
);

vendorSchema.index({ "registeredAddress.province": 1, "registeredAddress.district": 1, "registeredAddress.municipality": 1 });
vendorSchema.index({ "physicalAddress.province": 1, "physicalAddress.district": 1, "physicalAddress.municipality": 1 });

vendorSchema.plugin(softDeleteFilter);

export const Vendor = mongoose.model("Vendor", vendorSchema);
