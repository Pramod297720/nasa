import asyncHandler from "express-async-handler";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";

import { Vendor } from "../model/vendor.js";
import { User } from "../model/user.js";
import { Product } from "../model/product.js";
import { Service } from "../model/service.js";

import {
  HTTP422Error,
  HTTP404Error,
  HTTP403Error,
} from "../errors/httpErrors.js";

import {
  createVendorSchema,
  updateVendorSchema,
} from "../validators/vendorSchema.js";

import {
  copyFileInCloudinary,
  deleteFileFromCloudinary,
} from "../services/cloudinary.js";

import { isAdmin } from "../helpers/isAdminCheckHelper.js";
import { mapIds } from "../utils/mapIds.js";
import { createNotificationService } from "../services/notification.js";
import { validateDeliveryAddress } from "../services/address/deliveryAddressValidation.service.js";
import {
  sendVendorDocumentApprovalEmailService,
  sendVerificationEmailService,
} from "../services/mailService.js";

import { VendorFollow } from "../model/vendorFollow.js";
import { Review } from "../model/review.js";

dotenv.config();

const JWT_SECRET = process.env.JWT_SECRET;
const VENDOR_PORTAL_VERIFY_VENDOR_EMAIL_URL =
  process.env.VENDOR_PORTAL_VERIFY_VENDOR_EMAIL_URL;

//Address
const validateAndBuildAddress = async (address, session = null) => {
  if (!address) return address;
  return validateDeliveryAddress(address, { session });
};

const vendorCreateProcessDocument = async (doc) => {
  if (!doc.url || !doc.type || !doc.publicId) {
    throw new HTTP422Error("Document URL, type, and publicId are required");
  }

  const copyResult = await copyFileInCloudinary({
    fileUrl: doc.url,
    publicId: doc.publicId,
    resourceType: doc.resourceType || "raw",
    altText: doc.altText || "",
    targetFolderPath: "vendors",
  });

  const processedDoc = {
    url: copyResult.fileUrl,
    publicId: copyResult.publicId,
    resourceType: copyResult.resourceType || "raw",
    type: doc.type,
    verified: false,
    createdAt: doc.createdAt || new Date(),
  };

  let notificationData = null;

  // Handle verification/rejection - only one can be true
  if (doc.verified === true) {
    processedDoc.verified = true;
    processedDoc.verifiedAt = new Date();
    processedDoc.rejectedAt = null;
    processedDoc.rejectionReason = null;
    notificationData = { status: "approved", type: doc.type };
  } else if (doc.rejectedAt || doc.rejectionReason) {
    processedDoc.verified = false;
    processedDoc.verifiedAt = null;
    processedDoc.rejectedAt = new Date();
    processedDoc.rejectionReason = doc.rejectionReason || "No reason provided";
    notificationData = {
      status: "rejected",
      type: doc.type,
      reason: processedDoc.rejectionReason,
    };
  } else {
    // Pending state
    processedDoc.verifiedAt = null;
    processedDoc.rejectedAt = null;
    processedDoc.rejectionReason = null;
  }

  return { processedDoc, notificationData };
};

// Helper: Process document for vendor update
const vendorUpdateProcessDocument = async (doc, existingDoc) => {
  if (!doc.url || !doc.type || !doc.publicId) {
    throw new HTTP422Error("Document URL, type, and publicId are required");
  }

  let notificationData = null;

  // New document - copy to Cloudinary
  if (!existingDoc) {
    const copyResult = await copyFileInCloudinary({
      fileUrl: doc.url,
      publicId: doc.publicId,
      resourceType: doc.resourceType || "raw",
      altText: doc.altText || "",
      targetFolderPath: "vendors",
    });

    const processedDoc = {
      url: copyResult.fileUrl,
      publicId: copyResult.publicId,
      resourceType: copyResult.resourceType || "raw",
      name: doc.name || "",
      type: doc.type,
      verified: false,
      createdAt: doc.createdAt || new Date(),
      altText: doc.altText || "",
    };

    // Handle verification/rejection
    if (doc.verified === true) {
      processedDoc.verified = true;
      processedDoc.verifiedAt = new Date();
      processedDoc.rejectedAt = null;
      processedDoc.rejectionReason = null;
      notificationData = { status: "approved", type: doc.type };
    } else if (doc.rejectedAt || doc.rejectionReason) {
      processedDoc.verified = false;
      processedDoc.verifiedAt = null;
      processedDoc.rejectedAt = new Date();
      processedDoc.rejectionReason =
        doc.rejectionReason || "No reason provided";
      notificationData = {
        status: "rejected",
        type: doc.type,
        reason: processedDoc.rejectionReason,
      };
    } else {
      processedDoc.verifiedAt = null;
      processedDoc.rejectedAt = null;
      processedDoc.rejectionReason = null;
    }

    return { processedDoc, notificationData };
  }

  // Existing document - update state
  const updatedDoc = existingDoc.toObject
    ? existingDoc.toObject()
    : { ...existingDoc };

  const isAlreadyVerified =
    existingDoc.verified === true || existingDoc.verifiedAt;
  const isAlreadyRejected =
    existingDoc.rejectedAt || existingDoc.rejectionReason;

  if (isAlreadyVerified) {
    if (doc.rejectedAt || doc.rejectionReason) {
      throw new HTTP422Error(
        `Document ${doc.type} is already verified and cannot be rejected`,
      );
    }
    updatedDoc.verified = true;
    updatedDoc.verifiedAt = existingDoc.verifiedAt;
    updatedDoc.rejectedAt = null;
    updatedDoc.rejectionReason = null;
  } else if (isAlreadyRejected) {
    if (doc.verified === true) {
      throw new HTTP422Error(
        `Document ${doc.type} is already rejected and cannot be verified`,
      );
    }
    updatedDoc.verified = false;
    updatedDoc.verifiedAt = null;
    updatedDoc.rejectedAt = existingDoc.rejectedAt;
    updatedDoc.rejectionReason = existingDoc.rejectionReason;
  } else {
    // Pending state - can verify or reject
    if (doc.verified === true) {
      updatedDoc.verified = true;
      updatedDoc.verifiedAt = new Date();
      updatedDoc.rejectedAt = null;
      updatedDoc.rejectionReason = null;
      notificationData = { status: "approved", type: doc.type };
    } else if (doc.rejectedAt || doc.rejectionReason) {
      updatedDoc.verified = false;
      updatedDoc.verifiedAt = null;
      updatedDoc.rejectedAt = new Date();
      updatedDoc.rejectionReason = doc.rejectionReason || "No reason provided";
      notificationData = {
        status: "rejected",
        type: doc.type,
        reason: updatedDoc.rejectionReason,
      };
    }
  }

  // Update other fields
  if (doc.altText !== undefined) updatedDoc.altText = doc.altText;
  if (doc.name !== undefined) updatedDoc.name = doc.name;

  return { processedDoc: updatedDoc, notificationData };
};

// Create VENDOR
export const createVendor = asyncHandler(async (req, res, next) => {
  const parsed = createVendorSchema.safeParse(req.body);
  if (!parsed.success) {
    const validationErrors = parsed.error.errors
      .map((err) => `${err.path.join(".")} - ${err.message}`)
      .join(", ");
    throw new HTTP422Error(validationErrors);
  }

  const data = parsed.data;
  const vendorDocuments = data.documents || [];
  const paymentQR = data.paymentQR;
  const accountManagerData = data.accountManager;

  const [existingVendorEmail, existingVendorPhone] = await Promise.all([
    Vendor.findOne({ vendorEmail: data.vendorEmail }),
    data.vendorPhone ? Vendor.findOne({ vendorPhone: data.vendorPhone }) : null,
  ]);

  if (existingVendorEmail)
    throw new HTTP422Error("Vendor with this email already exists");
  if (existingVendorPhone)
    throw new HTTP422Error("Vendor with this phone number already exists");

  if (data.panVatNo) {
    const existingPANVAT = await Vendor.findOne({ panVatNo: data.panVatNo });
    if (existingPANVAT)
      throw new HTTP422Error("Vendor with this PAN/VAT number already exists");
  }

  const [existingUserEmail, existingUserPhone] = await Promise.all([
    User.findOne({ email: accountManagerData.email }),
    User.findOne({ phone: accountManagerData.phone }),
  ]);

  if (existingUserEmail)
    throw new HTTP422Error("User with this email already exists");
  if (existingUserPhone)
    throw new HTTP422Error("User with this phone number already exists");

  let movedDocuments = [];
  let processedQR = null;

  try {
    if (paymentQR && paymentQR.url && paymentQR.publicId) {
      const qrCopyResult = await copyFileInCloudinary({
        fileUrl: paymentQR.url,
        publicId: paymentQR.publicId,
        resourceType: paymentQR.resourceType || "image",
        altText: paymentQR.altText || "",
        targetFolderPath: "vendorsQR",
      });
      processedQR = {
        url: qrCopyResult.fileUrl,
        publicId: qrCopyResult.publicId,
        resourceType: qrCopyResult.resourceType || "image",
        altText: paymentQR.altText || "",
      };
    }

    const documentNotifications = [];
    for (const doc of vendorDocuments) {
      const { processedDoc, notificationData } =
        await vendorCreateProcessDocument(doc);
      movedDocuments.push(processedDoc);
      if (notificationData) documentNotifications.push(notificationData);
    }

    const hashedPassword = await bcrypt.hash(accountManagerData.password, 10);

    const userVerificationToken = jwt.sign(
      { email: accountManagerData.email },
      JWT_SECRET,
      { expiresIn: "1h" },
    );
    const vendorVerificationToken = jwt.sign(
      { vendorEmail: data.vendorEmail },
      JWT_SECRET,
      { expiresIn: "1h" },
    );

    const session = await mongoose.startSession();
    let savedUser, savedVendor;

    try {
      await session.withTransaction(async () => {
        const newUser = new User({
          email: accountManagerData.email,
          password: hashedPassword,
          name: accountManagerData.name,
          phone: accountManagerData.phone,
          verificationToken: userVerificationToken,
          role: "vendor_user",
          verifiedDate: new Date(),
          status: "active",
        });
        savedUser = await newUser.save({ session });

        // ✅ address validation + fullText creation inside transaction
        const registeredAddress = await validateAndBuildAddress(
          data.registeredAddress,
          session,
        );
        const physicalAddress = await validateAndBuildAddress(
          data.physicalAddress,
          session,
        );

        const vendorPayload = {
          vendorName: data.vendorName,
          vendorEmail: data.vendorEmail,
          vendorPhone: data.vendorPhone,
          companyType: data.companyType,
          businessType: data.businessType,
          registrationDate: data.registrationDate,
          panVatNo: data.panVatNo,
          bankName: data.bankName,
          accountNumber: data.accountNumber,
          accountHolderName: data.accountHolderName,

          // ✅ stored with ids + fullText
          registeredAddress,
          physicalAddress,

          status: data.status || "inactive",
          deliveryOptions: data.deliveryOptions,
          accountManager: savedUser._id,
          vendorUsers: [savedUser._id],
          verificationToken: vendorVerificationToken,
          documents: movedDocuments,
          ...(processedQR && { paymentQR: processedQR }),
        };

        const newVendor = new Vendor(vendorPayload);
        savedVendor = await newVendor.save({ session });

        savedUser.vendor = savedVendor._id;
        await savedUser.save({ session });
      });

      session.endSession();

      await sendVerificationEmailService(
        data.vendorEmail,
        `${VENDOR_PORTAL_VERIFY_VENDOR_EMAIL_URL}?token=${vendorVerificationToken}`,
      );

      // Notifications for approved/rejected docs
      for (const notification of documentNotifications) {
        const title = `Document ${notification.status === "approved" ? "Approved" : "Rejected"}`;
        let message = `Your uploaded document "${notification.type}" was ${notification.status}.`;
        if (notification.status === "rejected" && notification.reason) {
          message += ` Reason: ${notification.reason}.`;
        }
        message += ` On ${new Date().toLocaleDateString()}.`;

        try {
          await createNotificationService({
            title,
            message,
            type: "vendor-document",
            relatedModel: "Vendor",
            relatedId: savedVendor._id,
            createdForVendor: savedVendor._id,
            redirect: {
              vendorUrl: `/vendor-profile`,
              adminUrl: `/admin/vendors/${savedVendor._id}`,
            },
            createdBy: req.userId,
          });

          sendVendorDocumentApprovalEmailService({
            vendor: savedVendor,
            status: notification.status,
            documentType: notification.type,
            rejectionReason: notification.reason || null,
          }).catch(() => { });
        } catch (e) {
          console.error("Failed to send notification:", e);
        }
      }

      const populatedVendor = await Vendor.findById(savedVendor._id)
        .populate("accountManager")
        .populate("vendorUsers");

      res.status(201).json({
        success: true,
        message: "Vendor and account manager created successfully.",
        data: mapIds(populatedVendor),
      });
    } catch (err) {
      session.endSession();

      for (const doc of movedDocuments) {
        if (doc.publicId) {
          await deleteFileFromCloudinary(
            doc.publicId,
            doc.resourceType || "raw",
          );
        }
      }
      if (processedQR?.publicId) {
        await deleteFileFromCloudinary(
          processedQR.publicId,
          processedQR.resourceType || "image",
        );
      }

      if (err.code === 11000) {
        return next(
          new HTTP422Error("Duplicate key: email or phone already exists"),
        );
      }

      console.error("Error in vendor creation:", err);
      return next(new HTTP422Error("Failed to create vendor"));
    }
  } catch (error) {
    for (const doc of movedDocuments) {
      if (doc.publicId) {
        await deleteFileFromCloudinary(doc.publicId, doc.resourceType || "raw");
      }
    }
    if (processedQR?.publicId) {
      await deleteFileFromCloudinary(
        processedQR.publicId,
        processedQR.resourceType || "image",
      );
    }
    next(error);
  }
});

// Get VENDOR by ID (active or inactive)
export const getVendorById = asyncHandler(async (req, res) => {
  const vendorId = req.params.id;

  // Fetch vendor (even if marked deleted)
  const vendor = await Vendor.findOne({ _id: vendorId, includeDeleted: true })
    .populate("accountManager")
    .populate("vendorUsers")
    .lean({ virtuals: true });

  if (!vendor) {
    throw new HTTP404Error("Vendor not found");
  }

  // Followers count
  const vendorFollowersCount = await VendorFollow.countDocuments({
    vendor: vendorId,
  });

  // Vendor Rating (avg rating across products)
  const ratingAgg = await Review.aggregate([
    {
      $lookup: {
        from: "products",
        localField: "reviewable",
        foreignField: "_id",
        as: "product",
      },
    },
    { $unwind: "$product" },
    { $match: { "product.vendor": new mongoose.Types.ObjectId(vendorId) } },
    { $group: { _id: null, avgRating: { $avg: "$rating" } } },
  ]);

  const vendorRating = ratingAgg[0]?.avgRating || 0;

  // Detect portal (headers are always lowercase)
  const portalHeader = req.headers["x-portal"];

  if (portalHeader === "USER_PORTAL") {
    const vendorData = {
      vendorName: vendor.vendorName,
      vendorLogo: vendor.vendorLogo,
      vendorFollowersCount,
      vendorRating,
    };

    return res.status(200).json({
      success: true,
      message: "Vendor fetched successfully.",
      data: mapIds(vendorData),
    });
  }

  // Default response (for customer app or admin)
  return res.status(200).json({
    success: true,
    message: "Vendor fetched successfully.",
    data: mapIds({
      ...vendor,
      vendorFollowersCount: vendorFollowersCount || 0,
      vendorRating,
    }),
  });
});

export const getVendors = async (req, res, next) => {
  try {
    const {
      page = 1,
      size = 10,
      searchTerm,
      sortField = "name",
      sortOrder = "desc",
      status = "active",
      deleted = "false",
      pendingApproval = "false", // if this is true its highest priority -> should retrun all active, inactive (not deleted) sorting and pagiation should work as is
    } = req.query;

    const parsedPage = Math.max(Number.parseInt(page, 10) || 1, 1);
    const parsedSize = Math.max(Number.parseInt(size, 10) || 10, 1);

    const filter = {};

    // Pending approval filter - highest priority
    if (pendingApproval === "true") {
      // Return vendors with at least one document that is pending (not verified and not rejected)
      filter.status = { $in: ["active", "inactive"] };
      filter.markedForDeletion = { $ne: true };
      filter.documents = {
        $elemMatch: {
          verified: false,
          verifiedAt: null,
          rejectedAt: null,
        },
      };
    } else {
      // Normal filtering logic
      if (searchTerm) {
        filter.$or = [
          { vendorName: { $regex: searchTerm, $options: "i" } },
          { vendorEmail: { $regex: searchTerm, $options: "i" } },
          { vendorPhone: { $regex: searchTerm, $options: "i" } },
        ];
      }

      if (status && status !== "all") {
        filter.status = status;
      }

      // Deleted filter - show only deleted items if deleted=true
      if (deleted === "true") {
        filter.markedForDeletion = true;
        filter.includeDeleted = true;
        filter.status = "inactive";
      }
    }

    const sort = {
      [sortField]: sortOrder === "asc" ? 1 : -1,
    };

    const vendors = await Vendor.find(filter)
      .sort(sort)
      .skip((parsedPage - 1) * parsedSize)
      .limit(parsedSize)
      .populate("accountManager")
      .populate("vendorUsers");

    const totalRecords = await Vendor.countDocuments({
      status: { $in: ["active", "inactive"] },
    });
    const activeRecords = await Vendor.countDocuments({ status: "active" });
    const inactiveRecords = await Vendor.countDocuments({ status: "inactive" });
    const totalRecordsForCurrentFilter = await Vendor.countDocuments(filter);

    return res.status(200).json({
      success: true,
      message: "Vendors fetched successfully",
      data: mapIds(vendors),
      pagination: {
        totalRecords,
        activeRecords,
        inactiveRecords,
        totalRecordsForCurrentFilter,
        page: parsedPage,
        size: parsedSize,
        totalPages: Math.ceil(totalRecords / parsedSize),
      },
    });
  } catch (error) {
    console.error("Error fetching vendors:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch vendors",
      error: error.message,
    });
  }
};

/**
 * Validate if vendor can be marked as profile completed
 * @param {Object} vendor - Vendor document
 * @throws {Error} If validation fails
 */

function checkProfileCompletion(vendor) {
  const missingFields = [];

  if (!vendor.vendorName) missingFields.push("Vendor name");
  if (!vendor.vendorEmail) missingFields.push("Vendor email");
  if (!vendor.verifiedDate) missingFields.push("Vendor email verification");

  const hasApprovedDoc = vendor.documents?.some((doc) => doc.verified === true);
  if (!hasApprovedDoc) missingFields.push("At least one approved document");

  if (!vendor.proprietorName) missingFields.push("Proprietor name");
  if (!vendor.proprietorEmail) missingFields.push("Proprietor email");
  if (!vendor.proprietorPhone) missingFields.push("Proprietor phone");

  const hasLogo = vendor.vendorLogo?.url;
  const hasSignature = vendor.proprietorSignature?.url;
  if (!hasLogo && !hasSignature)
    missingFields.push("Vendor logo or proprietor signature");

  if (!vendor.termsAndConditionsAccepted)
    missingFields.push("Terms and conditions acceptance");
  if (!vendor.companyType) missingFields.push("Company type");
  if (!vendor.businessType) missingFields.push("Business type");
  if (!vendor.panVatNo) missingFields.push("PAN/VAT number");

  return {
    isComplete: missingFields.length === 0,
    missingFields,
  };
}

export const updateVendor = asyncHandler(async (req, res, next) => {
  const vendorId = req.params.id;
  const parsed = updateVendorSchema.safeParse({ ...req.body, id: vendorId });

  if (!parsed.success) {
    const validationErrors = parsed.error.errors
      .map((err) => `${err.path.join(".")} - ${err.message}`)
      .join(", ");
    throw new HTTP422Error(validationErrors);
  }

  const data = parsed.data;
  const vendorDocuments = data.documents || [];
  const paymentQR = data.paymentQR;

  const vendor = await Vendor.findById(vendorId);
  if (!vendor) throw new HTTP404Error("Vendor not found");

  if (data.panVatNo && data.panVatNo !== vendor.panVatNo) {
    const existingPANVAT = await Vendor.findOne({ panVatNo: data.panVatNo });
    if (existingPANVAT)
      throw new HTTP422Error("Vendor with this PAN/VAT number already exists");
  }

  const reqUser = await User.findById(req.userId);
  if (!reqUser) throw new HTTP404Error("User not found");

  const isAdminUser = isAdmin(reqUser);
  const isAccountManagerOfVendor =
    reqUser.role === "vendor_user" &&
    vendor.accountManager?.toString() === reqUser._id?.toString();

  if (!isAdminUser && !isAccountManagerOfVendor) {
    throw new HTTP403Error("Unauthorized to update this vendor");
  }

  // ✅ validate + build fullText only if addresses provided by frontend
  if (data.registeredAddress !== undefined) {
    data.registeredAddress = await validateAndBuildAddress(
      data.registeredAddress,
    );
  }
  if (data.physicalAddress !== undefined) {
    data.physicalAddress = await validateAndBuildAddress(data.physicalAddress);
  }

  let movedDocuments = [];
  let oldDocuments = vendor.documents || [];
  let processedQR = null;
  const oldQR = vendor.paymentQR;

  try {
    /* ✅ PAYMENT QR BEHAVIOR
       - paymentQR === undefined  -> keep existing
       - paymentQR has data       -> upload/replace or update altText
       - paymentQR is null/empty  -> remove existing
    */
    if (paymentQR === undefined) {
      processedQR = oldQR; // keep
    } else if (paymentQR && paymentQR.url && paymentQR.publicId) {
      const isNewQR = !oldQR || oldQR.publicId !== paymentQR.publicId;
      const isAltTextChanged = !!oldQR && oldQR.altText !== paymentQR.altText;

      if (isNewQR) {
        const qrCopyResult = await copyFileInCloudinary({
          fileUrl: paymentQR.url,
          publicId: paymentQR.publicId,
          resourceType: paymentQR.resourceType || "image",
          altText: paymentQR.altText || "",
          targetFolderPath: "vendorsQR",
        });

        processedQR = {
          url: qrCopyResult.fileUrl,
          publicId: qrCopyResult.publicId,
          resourceType: qrCopyResult.resourceType || "image",
          altText: paymentQR.altText || "",
        };

        // delete old if replaced
        if (oldQR?.publicId) {
          await deleteFileFromCloudinary(
            oldQR.publicId,
            oldQR.resourceType || "image",
          );
        }
      } else if (isAltTextChanged) {
        processedQR = {
          url: oldQR.url,
          publicId: oldQR.publicId,
          resourceType: oldQR.resourceType || "image",
          altText: paymentQR.altText || "",
        };
      } else {
        processedQR = oldQR;
      }
    } else {
      // explicit remove
      if (oldQR?.publicId) {
        await deleteFileFromCloudinary(
          oldQR.publicId,
          oldQR.resourceType || "image",
        );
      }
      processedQR = null;
    }

    // Process documents
    const documentNotifications = [];
    for (const doc of vendorDocuments) {
      const existingDoc = oldDocuments.find(
        (oldDoc) => oldDoc.publicId === doc.publicId,
      );
      const { processedDoc, notificationData } =
        await vendorUpdateProcessDocument(doc, existingDoc);
      movedDocuments.push(processedDoc);
      if (notificationData) documentNotifications.push(notificationData);
    }

    // Delete old docs no longer present
    const docsToDelete = oldDocuments.filter(
      (oldDoc) =>
        !vendorDocuments.find((newDoc) => newDoc.publicId === oldDoc.publicId),
    );
    for (const doc of docsToDelete) {
      if (doc.publicId) {
        await deleteFileFromCloudinary(doc.publicId, doc.resourceType || "raw");
      }
    }

    // ✅ safer updatePayload (do NOT spread vendor.toObject())
    const updatePayload = {
      ...data,
      documents: movedDocuments,
      paymentQR: processedQR,
    };
    delete updatePayload.id;

    // auto profile completion
    const tempVendor = {
      ...vendor.toObject(),
      ...updatePayload,
    };
    const { isComplete, missingFields } = checkProfileCompletion(tempVendor);
    updatePayload.vendorProfileCompleted = isComplete;

    const updatedVendor = await Vendor.findByIdAndUpdate(
      vendorId,
      updatePayload,
      {
        new: true,
        runValidators: true,
      },
    )
      .populate("accountManager")
      .populate("vendorUsers")
      .select(
        "-accountManager.password -vendorUsers.password -accountManager.verificationToken -vendorUsers.verificationToken",
      );

    if (!updatedVendor) throw new HTTP404Error("Vendor not found");

    // Notifications for doc approval/reject
    for (const notification of documentNotifications) {
      const title = `Document ${notification.status === "approved" ? "Approved" : "Rejected"}`;
      let message = `Your uploaded document "${notification.type}" was ${notification.status}.`;
      if (notification.status === "rejected" && notification.reason) {
        message += ` Reason: ${notification.reason}.`;
      }
      message += ` On ${new Date().toLocaleDateString()}.`;

      try {
        await createNotificationService({
          title,
          message,
          type: "vendor-document",
          relatedModel: "Vendor",
          relatedId: vendorId,
          createdForVendor: vendorId,
          redirect: {
            vendorUrl: `/vendor-profile`,
            adminUrl: `/admin/vendors/${vendorId}`,
          },
          createdBy: req.userId,
        });

        sendVendorDocumentApprovalEmailService({
          vendor: updatedVendor,
          status: notification.status,
          documentType: notification.type,
          rejectionReason: notification.reason || null,
        }).catch(() => { });
      } catch (e) {
        console.error("Failed to send notification:", e);
      }
    }

    return res.status(200).json({
      success: true,
      message: "Vendor updated successfully.",
      data: mapIds(updatedVendor),
      profileCompletion: {
        isComplete,
        missingFields: isComplete ? [] : missingFields,
      },
    });
  } catch (error) {
    // Cleanup moved docs if update fails
    for (const doc of movedDocuments) {
      if (doc.publicId) {
        await deleteFileFromCloudinary(doc.publicId, doc.resourceType || "raw");
      }
    }
    next(error);
  }
});

// ✅ New endpoint to check profile completion status
export const getVendorProfileStatus = asyncHandler(async (req, res, next) => {
  const vendorId = req.params.id;

  const vendor = await Vendor.findById(vendorId);
  if (!vendor) {
    throw new HTTP404Error("Vendor not found");
  }

  const { isComplete, missingFields } = checkProfileCompletion(vendor);

  res.status(200).json({
    success: true,
    data: {
      vendorId: vendor._id,
      vendorName: vendor.vendorName,
      isProfileComplete: isComplete,
      missingFields: isComplete ? [] : missingFields,
      completionPercentage: calculateCompletionPercentage(vendor),
    },
  });
});

// Helper function to calculate completion percentage
function calculateCompletionPercentage(vendor) {
  const totalFields = 9; // Total required fields for completion
  let completedFields = 0;

  if (vendor.documents?.some((doc) => doc.verified === true)) completedFields++;
  if (vendor.proprietorName) completedFields++;
  if (vendor.proprietorEmail) completedFields++;
  if (vendor.proprietorPhone) completedFields++;
  if (vendor.vendorLogo?.url || vendor.proprietorSignature?.url)
    completedFields++;
  if (vendor.termsAndConditionsAccepted) completedFields++;
  if (vendor.companyType) completedFields++;
  if (vendor.businessType) completedFields++;
  if (vendor.panVatNo) completedFields++;

  return Math.round((completedFields / totalFields) * 100);
}
// export const updateVendor = asyncHandler(async (req, res, next) => {
//     const vendorId = req.params.id;
//     const parsed = updateVendorSchema.safeParse({ ...req.body, id: vendorId });

//     if (!parsed.success) {
//         const validationErrors = parsed.error.errors
//             .map(err => `${err.path.join('.')} - ${err.message}`)
//             .join(', ');
//         throw new HTTP422Error(validationErrors);
//     }

//     const data = parsed.data;
//     const vendorDocuments = data.documents || [];
//     const paymentQR = data.paymentQR;

//     const vendor = await Vendor.findById(vendorId);
//     if (!vendor) {
//         throw new HTTP404Error('Vendor not found');
//     }

//     // Check if PAN/VAT number already exists (if provided and different from current)
//     if (data.panVatNo && data.panVatNo !== vendor.panVatNo) {
//         const existingPANVAT = await Vendor.findOne({ panVatNo: data.panVatNo });
//         if (existingPANVAT) {
//             throw new HTTP422Error('Vendor with this PAN/VAT number already exists');
//         }
//     }

//     // ✅ Add this check here
//     const reqUser = await User.findById(req.userId);
//     if (!reqUser) {
//         throw new HTTP404Error('User not found');
//     }

//     const isAdminUser = isAdmin(reqUser);
//     const isAccountManagerOfVendor = reqUser.role === 'vendor_user' &&
//         vendor.accountManager?.toString() === reqUser._id?.toString();

//     if (!isAdminUser && !isAccountManagerOfVendor) {
//         throw new HTTP403Error('Unauthorized to update this vendor');
//     }

//     let movedDocuments = [];
//     let oldDocuments = vendor.documents || [];
//     let processedQR = null;
//     let oldQR = vendor.paymentQR;

//     try {
//         // Process payment QR logic
//         if (paymentQR !== undefined) {
//             // paymentQR field is explicitly provided in request
//             if (paymentQR && paymentQR.url && paymentQR.publicId) {
//                 // QR data provided - process it
//                 // Check if it's a different QR, new QR, or altText has changed
//                 const isNewQR = !oldQR || oldQR.publicId !== paymentQR.publicId;
//                 const isAltTextChanged = oldQR && oldQR.altText !== paymentQR.altText;

//                 if (isNewQR) {
//                     // New or different QR - upload to Cloudinary
//                     const qrCopyResult = await copyFileInCloudinary({
//                         fileUrl: paymentQR.url,
//                         publicId: paymentQR.publicId,
//                         resourceType: paymentQR.resourceType || 'image',
//                         altText: paymentQR.altText || '',
//                         targetFolderPath: 'vendorsQR',
//                     });

//                     processedQR = {
//                         url: qrCopyResult.fileUrl,
//                         publicId: qrCopyResult.publicId,
//                         resourceType: qrCopyResult.resourceType || 'image',
//                         altText: paymentQR.altText || '',
//                     };
//                 } else if (isAltTextChanged) {
//                     // Same QR but altText changed - update metadata only
//                     processedQR = {
//                         url: oldQR.url,
//                         publicId: oldQR.publicId,
//                         resourceType: oldQR.resourceType || 'image',
//                         altText: paymentQR.altText || '',
//                     };
//                 } else {
//                     // Keep existing QR unchanged
//                     processedQR = oldQR;
//                 }
//             } else {
//                 // QR field provided but empty/invalid - remove existing QR
//                 if (oldQR && oldQR.publicId) {
//                     await deleteFileFromCloudinary(oldQR.publicId, oldQR.resourceType || 'image');
//                 }
//                 processedQR = null;
//             }
//         } else {
//             // paymentQR field not provided from frontend - remove existing QR
//             if (oldQR && oldQR.publicId) {
//                 await deleteFileFromCloudinary(oldQR.publicId, oldQR.resourceType || 'image');
//             }
//             processedQR = null;
//         }

//         // Process documents
//         const documentNotifications = [];
//         for (const doc of vendorDocuments) {
//             const existingDoc = oldDocuments.find(oldDoc => oldDoc.publicId === doc.publicId);
//             const { processedDoc, notificationData } = await vendorUpdateProcessDocument(doc, existingDoc);
//             movedDocuments.push(processedDoc);
//             if (notificationData) {
//                 documentNotifications.push(notificationData);
//             }
//         }

//         // Delete old docs that are no longer present
//         const docsToDelete = oldDocuments.filter(
//             (oldDoc) => !vendorDocuments.find((newDoc) => newDoc.publicId === oldDoc.publicId)
//         );
//         for (const doc of docsToDelete) {
//             if (doc.publicId) {
//                 await deleteFileFromCloudinary(doc.publicId, doc.resourceType || 'raw');
//             }
//         }

//         // Delete old QR if it was replaced
//         if (oldQR && processedQR && oldQR.publicId && oldQR.publicId !== processedQR.publicId) {
//             await deleteFileFromCloudinary(oldQR.publicId, oldQR.resourceType || 'image');
//         }

//         const updatePayload = {
//             ...vendor.toObject(),
//             ...data,
//             documents: movedDocuments,
//             paymentQR: processedQR, // Always update QR (can be null for removal or object for update)
//         };

//         delete updatePayload.id;

//         const updatedVendor = await Vendor.findByIdAndUpdate(vendorId, updatePayload, {
//             new: true,
//             runValidators: true,
//         })
//             .populate('accountManager')
//             .populate('vendorUsers');

//         if (!updatedVendor) {
//             throw new HTTP404Error('Vendor not found');
//         }

//         // Send notifications for approved/rejected documents
//         for (const notification of documentNotifications) {
//             const title = `Document ${notification.status === 'approved' ? 'Approved' : 'Rejected'}`;
//             let message = `Your uploaded document "${notification.type}" was ${notification.status}.`;
//             if (notification.status === 'rejected' && notification.reason) {
//                 message += ` Reason: ${notification.reason}.`;
//             }
//             message += ` On ${new Date().toLocaleDateString()}.`;

//             try {
//                 await createNotification({
//                     title,
//                     message,
//                     type: 'vendor-document',
//                     relatedModel: 'Vendor',
//                     relatedId: vendorId,
//                     createdForVendor: vendorId,
//                     redirect: {
//                         vendorUrl: `/vendor-profile`,
//                         adminUrl: `/admin/vendors/${vendorId}`,
//                     },
//                     createdBy: req.userId,
//                 });
//                 sendVendorDocumentApprovalEmail({
//                     vendor: updatedVendor,
//                     status: notification.status,
//                     documentType: notification.type,
//                     rejectionReason: notification.reason || null,
//                 }).catch(emailError => {
//                     console.error('Failed to send document approval email:', emailError);
//                 });
//             } catch (notifError) {
//                 console.error('Failed to send notification:', notifError);
//             }
//         }

//         res.status(200).json({
//             success: true,
//             message: 'Vendor updated successfully.',
//             data: mapIds(updatedVendor),
//         });
//     } catch (error) {
//         for (const doc of movedDocuments) {
//             if (doc.publicId) {
//                 await deleteFileFromCloudinary(doc.publicId, doc.resourceType || 'raw');
//             }
//         }

//         // Cleanup new QR if update fails
//         if (processedQR && (!oldQR || oldQR.publicId !== processedQR.publicId)) {
//             await deleteFileFromCloudinary(processedQR.publicId, processedQR.resourceType || 'image');
//         }

//         next(error);
//     }
// });

export const deleteVendor = asyncHandler(async (req, res, next) => {
  const vendorId = req.params.id;

  const vendor = await Vendor.findOne({ _id: vendorId, includeDeleted: true });
  if (!vendor) {
    throw new HTTP404Error("Vendor not found");
  }

  const reqUser = await User.findById(req.userId);
  if (!reqUser) {
    throw new HTTP404Error("User not found");
  }

  const admin = isAdmin(reqUser);
  if (!admin) {
    throw new HTTP403Error("Only administrators can delete vendors");
  }

  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      const now = new Date();

      const vendorDoc = await Vendor.findOne({
        _id: vendorId,
        includeDeleted: true,
      }).session(session);
      if (!vendorDoc) {
        throw new HTTP404Error("Vendor not found");
      }

      vendorDoc.status = "inactive";
      vendorDoc.markedForDeletion = true;
      vendorDoc.deletionDate = now;
      await vendorDoc.save({ session });

      const productsResult = await Product.updateMany(
        { vendor: vendorId },
        { status: "inactive", markedForDeletion: true, deletionDate: now },
        { session },
      );

      const servicesResult = await Service.updateMany(
        { vendor: vendorId },
        { status: "inactive", markedForDeletion: true, deletionDate: now },
        { session },
      );

      const usersResult = await User.updateMany(
        { vendor: vendorId },
        { status: "inactive", markedForDeletion: true, deletionDate: now },
        { session },
      );

      res.locals._deleteSummary = {
        vendorId,
        productsModified:
          productsResult.modifiedCount ?? productsResult.nModified ?? 0,
        servicesModified:
          servicesResult.modifiedCount ?? servicesResult.nModified ?? 0,
        usersModified: usersResult.modifiedCount ?? usersResult.nModified ?? 0,
      };
    });

    const summary = res.locals._deleteSummary || { vendorId };
    return res.status(200).json({
      success: true,
      message: "Vendor and related records marked for deletion",
      data: summary,
    });
  } catch (error) {
    throw new HTTP422Error(`Failed to delete vendor: ${error.message}`);
  } finally {
    try {
      session.endSession();
    } catch (e) {
      console.error("Error ending session:", e);
    }
  }
});

// Restore vendor and related records that were marked for deletion
export const restoreVendor = asyncHandler(async (req, res, next) => {
  const vendorId = req.params.id;

  // Check if vendor exists (including deleted)
  const vendor = await Vendor.findOne({ _id: vendorId, includeDeleted: true });
  if (!vendor) {
    throw new HTTP404Error("Vendor not found");
  }

  // Authorization check - only admins can restore vendors
  const reqUser = await User.findById(req.userId);
  if (!reqUser) {
    throw new HTTP404Error("User not found");
  }

  const admin = isAdmin(reqUser);
  if (!admin) {
    throw new HTTP403Error("Only administrators can restore vendors");
  }

  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      // Restore vendor: fetch including deleted and save inside session
      const vendorDoc = await Vendor.findOne({
        _id: vendorId,
        includeDeleted: true,
      }).session(session);
      if (!vendorDoc) {
        throw new HTTP404Error("Vendor not found");
      }
      vendorDoc.status = "active";
      vendorDoc.markedForDeletion = false;
      vendorDoc.deletionDate = null;
      await vendorDoc.save({ session });

      // Restore products
      const productsResult = await Product.updateMany(
        { vendor: vendorId },
        { status: "active", markedForDeletion: false, deletionDate: null },
        { session },
      );

      // Restore services
      const servicesResult = await Service.updateMany(
        { vendor: vendorId },
        { status: "active", markedForDeletion: false, deletionDate: null },
        { session },
      );

      // Restore vendor users
      const usersResult = await User.updateMany(
        { vendor: vendorId },
        { status: "active", markedForDeletion: false, deletionDate: null },
        { session },
      );

      res.locals._restoreSummary = {
        vendorId,
        productsModified:
          productsResult.modifiedCount ?? productsResult.nModified ?? 0,
        servicesModified:
          servicesResult.modifiedCount ?? servicesResult.nModified ?? 0,
        usersModified: usersResult.modifiedCount ?? usersResult.nModified ?? 0,
      };
    });

    const summary = res.locals._restoreSummary || { vendorId };
    return res.status(200).json({
      success: true,
      message: "Vendor and related records restored",
      data: summary,
    });
  } catch (error) {
    console.error("Failed to restore vendor:", error);
    throw new HTTP422Error(`Failed to restore vendor: ${error.message}`);
  } finally {
    try {
      session.endSession();
    } catch (e) {
      console.error("Error ending session:", e);
    }
  }
});

export const changeVendorStatus = asyncHandler(async (req, res, next) => {
  const vendorId = req.params.id;
  const { status } = req.body;

  if (!["active", "inactive"].includes(status)) {
    throw new HTTP422Error(
      'Invalid status value. Must be "active" or "inactive".',
    );
  }
  const vendor = await Vendor.findOne({ _id: vendorId, includeDeleted: true });
  if (!vendor) {
    throw new HTTP404Error("Vendor not found");
  }
  const reqUser = await User.findById(req.userId);
  if (!reqUser) {
    throw new HTTP404Error("User not found");
  }
  const admin = isAdmin(reqUser);
  if (!admin) {
    throw new HTTP403Error("Only administrators can change vendor status");
  }
  vendor.status = status;
  await vendor.save();
  res.status(200).json({
    success: true,
    message: "Vendor status updated successfully.",
    data: mapIds(vendor),
  });
});

export const changeVendorEmail = asyncHandler(async (req, res, next) => {
  const vendorId = req.params.id;
  const { newEmail } = req.body;
  const email_check = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!newEmail || !email_check.test(newEmail)) {
    throw new HTTP422Error("A valid newEmail is required.");
  }
  const vendor = await Vendor.findOne({ _id: vendorId, includeDeleted: true });
  if (!vendor) {
    throw new HTTP404Error("Vendor not found");
  }
  if (vendor.vendorEmail === newEmail) {
    throw new HTTP422Error("The new email is the same as the current email.");
  }

  const existingVendorWithEmail = await Vendor.findOne({
    vendorEmail: newEmail,
  });
  if (existingVendorWithEmail) {
    throw new HTTP422Error("Another vendor with this email already exists.");
  }
  const reqUser = await User.findById(req.userId);
  if (!reqUser) {
    throw new HTTP404Error("User not found");
  }
  const admin = isAdmin(reqUser);
  if (!admin) {
    throw new HTTP403Error("Only administrators can change vendor email");
  }

  const vendorVerificationToken = jwt.sign({ newEmail }, JWT_SECRET, {
    expiresIn: "1h",
  });
  vendor.vendorEmail = newEmail;
  vendor.verifiedDate = null; // Reset verification status
  vendor.verificationToken = vendorVerificationToken;
  await vendor.save();

  await Promise.all([
    sendVerificationEmailService(
      newEmail,
      `${VENDOR_PORTAL_VERIFY_VENDOR_EMAIL_URL}?token=${vendorVerificationToken}`,
    ),
  ]);
  res.status(200).json({
    success: true,
    message: "Vendor email updated successfully.",
    data: mapIds(vendor),
  });
});
