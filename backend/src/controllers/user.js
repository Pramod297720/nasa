import bcrypt from "bcryptjs";
import dotenv from "dotenv";
import asyncHandler from "express-async-handler";
import jwt from "jsonwebtoken";


import {
  HTTP404Error,
  HTTP422Error,
  HTTP401Error,
  HTTP403Error,
} from "../errors/httpErrors.js";

import { User } from "../model/user.js";
import { Vendor } from "../model/vendor.js";

import { isAdmin, isSuperAdmin } from "../helpers/isAdminCheckHelper.js";
import {
  updateUserSchema,
  createUserSchema,
} from "../validators/userSchema.js";

import {
  sendVerificationEmailService,
  sendPasswordResetEmailService,
  sendWelcomeEmailService,
  sendVendorDocumentApprovalEmailService,
} from "../services/mailService.js";

import { mapIds } from "../utils/mapIds.js";
import { validateDeliveryAddress } from "../services/address/deliveryAddressValidation.service.js";

dotenv.config();
const JWT_SECRET = process.env.JWT_SECRET;

const ADMIN_PORTAL_VERIFY_EMAIL_URL = process.env.ADMIN_PORTAL_VERIFY_EMAIL_URL;
const ADMIN_PORTAL_PASSWORD_RESET_URL =
  process.env.ADMIN_PORTAL_PASSWORD_RESET_URL;

const USER_PORTAL_VERIFY_EMAIL_URL = process.env.USER_PORTAL_VERIFY_EMAIL_URL;
const USER_PORTAL_PASSWORD_RESET_URL =
  process.env.USER_PORTAL_PASSWORD_RESET_URL;

const VENDOR_PORTAL_VERIFY_EMAIL_URL =
  process.env.VENDOR_PORTAL_VERIFY_EMAIL_URL;
const VENDOR_PORTAL_VERIFY_VENDOR_EMAIL_URL =
  process.env.VENDOR_PORTAL_VERIFY_VENDOR_EMAIL_URL;
const VENDOR_PORTAL_PASSWORD_RESET_URL =
  process.env.VENDOR_PORTAL_PASSWORD_RESET_URL;

async function validateAddressHierarchy(addresses) {
  if (!addresses || !Array.isArray(addresses)) return addresses;
  return Promise.all(addresses.map(async (address) => ({
    ...(address._id ? { _id: address._id } : {}),
    ...(await validateDeliveryAddress(address)),
  })));
}

/* -------------------------------------------------
   ✅ Create Vendor User (vendor staff)
------------------------------------------------- */
export const createVendorUser = async (req, res) => {
  try {
    const reqUserId = req.userId;
    const reqUser = await User.findById(reqUserId).populate("vendor");

    if (!reqUser) {
      return res
        .status(401)
        .json({ message: "Unauthorized: Requesting user not found" });
    }

    const isAccountManager =
      reqUser.role === "vendor_user" &&
      reqUser.vendor?.accountManager?.toString() === reqUserId;

    const isAdminUser = isAdmin(reqUser);

    // ✅ FIX: check boolean (NOT the isAdmin function)
    if (!isAccountManager && !isAdminUser) {
      return res.status(403).json({ message: "Unauthorized access" });
    }

    const parsed = createUserSchema.safeParse(req.body);
    if (!parsed.success) {
      return res
        .status(400)
        .json({ message: parsed.error.flatten().fieldErrors });
    }

    const data = parsed.data;

    // Check if vendor exists
    const vendorId = isAccountManager ? reqUser.vendor?._id : data.vendorId;
    if (!vendorId) {
      return res.status(422).json({ message: "vendorId is required" });
    }

    const vendor = await Vendor.findById(vendorId);
    if (!vendor) {
      return res.status(404).json({ message: "Vendor not found" });
    }

    // Hash password if provided
    let hashedPassword = undefined;
    if (data.password) {
      hashedPassword = await bcrypt.hash(data.password, 10);
    }

    const userVerificationToken = jwt.sign({ email: data.email }, JWT_SECRET, {
      expiresIn: "1h",
    });

    // ✅ Validate dropdown-address hierarchy if addresses provided
    const processedAddresses = await validateAddressHierarchy(data.addresses);

    const newUser = new User({
      ...data,
      addresses: processedAddresses || data.addresses,
      vendor: vendorId,
      password: hashedPassword,
      role: "vendor_user",
      verificationToken: userVerificationToken,
      verificationTokenSentAt: new Date(),
      status: "inactive",
    });

    await newUser.save();

    // Push to vendor.vendorUsers
    vendor.vendorUsers.push(newUser._id);
    await vendor.save();

    // Exclude password
    const { password, ...userWithoutPassword } = newUser.toObject();

    const verificationLink = `${VENDOR_PORTAL_VERIFY_EMAIL_URL}?token=${userVerificationToken}`;
    await sendVerificationEmailService(newUser.email, verificationLink);

    res.status(201).json({
      success: true,
      message: "Vendor user created successfully",
      data: mapIds(userWithoutPassword),
    });
  } catch (error) {
    console.error("Error creating vendor user:", error);
    res.status(500).json({ message: "Server error" });
  }
};

/* -------------------------------------------------
   ✅ Create User by Admin
------------------------------------------------- */
export const createUserByAdmin = asyncHandler(async (req, res, next) => {
  const reqUserId = req.userId;
  const reqUser = await User.findById(reqUserId);

  if (!isAdmin(reqUser)) {
    throw new HTTP401Error("Unauthorized: Only admin can create users");
  }

  const parsed = createUserSchema.safeParse(req.body);
  if (!parsed.success) {
    console.error("User creation validation failed:", parsed.error);
    throw new HTTP422Error(
      parsed.error.errors
        .map((e) => `${e.message} at ${e.path.join(".")}`)
        .join(", "),
    );
  }

  if (!isSuperAdmin(reqUser) && parsed.data.role === "admin") {
    throw new HTTP403Error(
      "Forbidden: Only super admin can create admin users",
    );
  }

  const data = parsed.data;
  const {
    dateOfBirth,
    email,
    gender,
    name,
    password,
    phone,
    role,
    vendorId,
    panNumber,
    addresses,
  } = data;

  try {
    // Check if vendor exists if vendorId is provided
    if (vendorId) {
      const vendor = await Vendor.findById(vendorId);
      if (!vendor) throw new HTTP404Error("Vendor not found");
      if (vendor.status !== "active") {
        throw new HTTP422Error("Cannot create user for inactive vendor");
      }
    }

    // Hash password only if provided (safe)
    let hashedPassword = undefined;
    if (password) {
      hashedPassword = await bcrypt.hash(password, 10);
    }

    const userVerificationToken = jwt.sign({ email }, JWT_SECRET, {
      expiresIn: "1h",
    });

    // ✅ Validate dropdown-address hierarchy if provided
    const processedAddresses = await validateAddressHierarchy(addresses);

    const newUser = new User({
      name,
      email,
      phone,
      dateOfBirth,
      role: role,
      addresses: processedAddresses ?? [],
      vendor: vendorId,
      password: hashedPassword,
      panNumber: panNumber,
      verificationToken: userVerificationToken,
      verificationTokenSentAt: new Date(),
      gender,
      status: "inactive",
    });

    await newUser.save();

    // if vendorId is provided, add user to vendor's vendorUsers
    if (vendorId) {
      const vendor = await Vendor.findById(vendorId);
      if (vendor) {
        vendor.vendorUsers.push(newUser._id);
        await vendor.save();
      }
    }

    // Send verification email link based on role
    let verificationLink = null;

    if (role === "vendor_user" && vendorId) {
      verificationLink = `${VENDOR_PORTAL_VERIFY_EMAIL_URL}?token=${userVerificationToken}`;
    } else if (role === "customer") {
      verificationLink = `${USER_PORTAL_VERIFY_EMAIL_URL}?token=${userVerificationToken}`;
    } else if (role === "admin") {
      verificationLink = `${ADMIN_PORTAL_VERIFY_EMAIL_URL}?token=${userVerificationToken}`;
    }

    if (verificationLink) {
      await sendVerificationEmailService(newUser.email, verificationLink);
    }

    res.status(201).json({
      success: true,
      message: "User created successfully.",
      data: {
        id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        phone: newUser.phone,
        dateOfBirth: newUser.dateOfBirth,
        gender: newUser.gender,
      },
    });
  } catch (error) {
    console.error("Error creating user:", error);
    next(error);
  }
});

/* -------------------------------------------------
   Get Users
------------------------------------------------- */
export const getUsers = asyncHandler(async (req, res, next) => {
  const requestingUser = await User.findById(req.userId);
  if (!isAdmin(requestingUser)) {
    throw new HTTP403Error("Only admins can view customer profiles.");
  }
  try {
    const {
      page = 1,
      size = 10,
      searchTerm,
      vendor,
      sortField = "name",
      sortOrder = "desc",
      status = "active",
      role,
      deleted = "false",
    } = req.query;

    const parsedPage = Math.max(parseInt(page, 10) || 1, 1);
    const parsedSize = Math.max(parseInt(size, 10) || 10, 1);

    const filter = {};
    if (searchTerm) {
      filter.$or = [
        { name: { $regex: searchTerm, $options: "i" } },
        { phone: { $regex: searchTerm, $options: "i" } },
        { email: { $regex: searchTerm, $options: "i" } },
      ];
    }

    // Handle deleted filter
    if (deleted === "true") {
      filter.markedForDeletion = true;
      filter.includeDeleted = true;
      filter.status = "inactive";
    } else {
      filter.markedForDeletion = { $ne: true };
    }

    if (status && status !== "all" && deleted !== "true") {
      filter.status = status;
    }

    if (vendor) {
      filter.vendor = vendor;
    }

    const sort = {
      [sortField]: sortOrder === "asc" ? 1 : -1,
    };

    if (role === "all") {
      filter.role = { $ne: "super_admin" };
    } else if (["admin", "vendor_user", "customer"].includes(role)) {
      filter.role = role;
    } else {
      filter.role = { $nin: ["admin", "super_admin"] };
    }

    const users = await User.find(filter)
      .select("-password -refreshToken -resetPasswordToken -verificationToken")
      .sort(sort)
      .skip((parsedPage - 1) * parsedSize)
      .limit(parsedSize)
      .populate("vendor", " _id vendorName ")
      .lean({ virtuals: true });

    const totalRecordsForCurrentFilter = await User.countDocuments(filter);

    const baseFilter = {
      status: { $in: ["active", "inactive"] },
    };

    if (vendor) {
      baseFilter.vendor = vendor;
    }

    const totalRecords = await User.countDocuments(baseFilter);

    const activeFilter = { status: "active" };
    if (vendor) activeFilter.vendor = vendor;

    const inactiveFilter = { status: "inactive" };
    if (vendor) inactiveFilter.vendor = vendor;

    const activeRecords = await User.countDocuments(activeFilter);
    const inactiveRecords = await User.countDocuments(inactiveFilter);

    return res.status(200).json({
      success: true,
      message: "Users fetched successfully",
      users: mapIds(users),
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
    console.error("Error fetching users:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch users",
      error: error.message,
    });
  }
});

/* -------------------------------------------------
   Get User By ID
------------------------------------------------- */
export const getUserById = asyncHandler(async (req, res) => {
  const requestingUser = await User.findById(req.userId);
  if (!isAdmin(requestingUser)) {
    throw new HTTP403Error("Only admins can view customer profiles.");
  }
  const user = await User.findOne({
    _id: req.params.id,
    includeDeleted: true,
  })
    .select("-password -refreshToken -resetPasswordToken -verificationToken")
    .populate("vendor", "_id vendorName");

  if (!user) {
    throw new HTTP404Error("User not found");
  }

  res.status(200).json({
    success: true,
    message: "User fetched successfully.",
    data: mapIds(user),
  });
});

/* -------------------------------------------------
   Update User (addresses now dropdown IDs)
------------------------------------------------- */
export const updateUser = asyncHandler(async (req, res, next) => {
  const reqUserId = req.userId;

  const reqUser = await User.findById(reqUserId).populate("vendor");
  if (!reqUser) {
    throw new HTTP401Error("Unauthorized: Requesting user not found");
  }

  const isAdminUser = isAdmin(reqUser);
  const isVendorUser = reqUser.role === "vendor_user";
  const isAccountManager =
    isVendorUser && reqUser.vendor?.accountManager?.toString() === reqUserId;

  const parsed = updateUserSchema.safeParse(req.body);
  if (!parsed.success) {
    console.error("User update validation failed:", parsed.error);
    throw new HTTP422Error(
      parsed.error.errors
        .map((e) => `${e.message} at ${e.path.join(".")}`)
        .join(", "),
    );
  }

  const data = parsed.data;
  const {
    name,
    phone,
    email,
    addresses,
    dateOfBirth,
    gender,
    role,
    status,
    panNumber,
  } = data;

  const targetUser = await User.findById(req.params.id).populate("vendor");
  if (!targetUser) {
    throw new HTTP404Error("User not found");
  }

  // ✅ Authorization Logic (correct boolean usage)
  if (isAdminUser) {
    // Admin can update anyone
  } else if (isAccountManager) {
    if (
      targetUser.role !== "vendor_user" ||
      !targetUser.vendor ||
      reqUser.vendor._id.toString() !== targetUser.vendor._id.toString()
    ) {
      throw new HTTP401Error(
        "Unauthorized: Vendors cannot update customer profiles or accounts",
      );
    }
  } else {
    throw new HTTP401Error(
      "Unauthorized: You do not have permission to update this user",
    );
  }

  // 🛡️ Prevent activating an account without credentials
  const isCurrentlyInactive = targetUser.status === "inactive";
  const hasNoAuth =
    !targetUser.password && !targetUser.oauthId && !targetUser.oauthProvider;
  if (isCurrentlyInactive && hasNoAuth && status && status !== "inactive") {
    throw new HTTP422Error(
      "User is inactive and cannot be activated without a password or OAuth credentials.",
    );
  }

  // 🛡️ Check panNumber uniqueness if being updated
  if (panNumber && panNumber !== targetUser.panNumber) {
    const existingUser = await User.findOne({
      panNumber,
      _id: { $ne: req.params.id },
    });
    if (existingUser) {
      throw new HTTP422Error(
        "PAN number is already registered to another user",
      );
    }
  }

  // ✅ Validate dropdown address hierarchy if addresses updated
  const processedAddresses = await validateAddressHierarchy(addresses);
  const addressesForUpdate = processedAddresses?.map((address) => {
    const existing = targetUser.addresses.id(address._id);
    return {
      ...address,
      ...(existing
        ? { _id: existing._id, isDefault: existing.isDefault }
        : { isDefault: false }),
    };
  });

  try {
    const updatedUser = await User.findByIdAndUpdate(
      req.params.id,
      {
        name: name ?? targetUser.name,
        email: email ?? targetUser.email,
        phone: phone ?? targetUser.phone,
        gender: gender ?? targetUser.gender,
        dateOfBirth: dateOfBirth ?? targetUser.dateOfBirth,
        addresses: addressesForUpdate ?? targetUser.addresses,
        status: status ?? targetUser.status,
        role: role ?? targetUser.role,
        panNumber: panNumber ?? targetUser.panNumber,
      },
      { new: true, runValidators: true },
    ).select("-password -refreshToken -resetPasswordToken -verificationToken");

    if (!updatedUser) {
      throw new HTTP404Error("User not found after update");
    }

    res.status(200).json({
      success: true,
      message: "User updated successfully.",
      data: mapIds(updatedUser),
    });
  } catch (error) {
    console.error("Error updating user:", error);
    next(error);
  }
});

/* -------------------------------------------------
   ✅ changeUserStatus (REQUIRED by routes)
------------------------------------------------- */
export const changeUserStatus = asyncHandler(async (req, res, next) => {
  const userId = req.params.id;
  const { status } = req.body;

  if (!["active", "inactive"].includes(status)) {
    throw new HTTP422Error(
      "Invalid status value. Must be 'active' or 'inactive'.",
    );
  }

  const reqUser = await User.findById(req.userId).populate("vendor");
  const targetUser = await User.findById(userId).populate("vendor");

  if (!targetUser) throw new HTTP404Error("User not found");

  // Only admin, super_admin or vendor account manager
  const isVendorManager =
    reqUser.role === "vendor_user" &&
    reqUser.vendor?.accountManager?.toString() === reqUser._id.toString();

  if (!["admin", "super_admin"].includes(reqUser.role) && !isVendorManager) {
    throw new HTTP401Error(
      "Unauthorized: You do not have permission to change user status",
    );
  }

  // Vendor manager restrictions
  if (reqUser.role === "vendor_user") {
    if (reqUser._id.toString() === userId) {
      throw new HTTP403Error("You cannot disable yourself");
    }
    if (targetUser.role !== "vendor_user" || reqUser.vendor?._id.toString() !== targetUser.vendor?._id.toString()) {
      throw new HTTP403Error(
        "Forbidden: Vendors cannot change customer accounts",
      );
    }
  }

  // Prevent status change for admins
  if (["admin", "super_admin"].includes(targetUser.role)) {
    throw new HTTP403Error("Cannot change status of admin/super_admin");
  }

  targetUser.status = status;
  await targetUser.save();

  res.status(200).json({
    success: true,
    message: `User status changed to ${status} successfully.`,
    data: mapIds(targetUser),
  });
});

/* -------------------------------------------------
   ✅ deleteUser (REQUIRED by routes)
------------------------------------------------- */
export const deleteUser = asyncHandler(async (req, res, next) => {
  const userId = req.params.id;
  const reqUserId = req.userId;

  if (!userId) {
    throw new HTTP422Error("User ID is required for deletion");
  }

  const reqUser = await User.findById(reqUserId).populate("vendor");
  if (!reqUser) {
    throw new HTTP401Error("Unauthorized: Requesting user not found");
  }

  const isAdminUser = isAdmin(reqUser);
  const isSuperAdminUser = isSuperAdmin(reqUser);
  const isVendorUser = reqUser.role === "vendor_user";
  const isAccountManager =
    isVendorUser && reqUser.vendor?.accountManager?.toString() === reqUserId;

  if (!isAdminUser && !isAccountManager) {
    throw new HTTP401Error(
      "Unauthorized: You do not have permission to delete this user",
    );
  }

  const targetUser = await User.findById(userId).populate("vendor");
  if (!targetUser) {
    throw new HTTP404Error("User not found");
  }

  const isTargetAdmin = isAdmin(targetUser);
  const isTargetAccountManager =
    targetUser.role === "vendor_user" &&
    targetUser.vendor?.accountManager?.toString() === targetUser._id.toString();

  // unless they are super admin
  if (!isSuperAdminUser && (isTargetAdmin || isTargetAccountManager)) {
    throw new HTTP403Error(
      "Forbidden: Cannot delete admin or account manager users",
    );
  }

  if (
    isAccountManager &&
    reqUser.vendor?._id.toString() !== targetUser.vendor?._id.toString()
  ) {
    throw new HTTP403Error(
      "Forbidden: You can only delete users under your own vendor",
    );
  }

  const session = await User.startSession();
  session.startTransaction();
  try {
    targetUser.status = "inactive";
    targetUser.markedForDeletion = true;
    targetUser.deletionDate = new Date();
    await targetUser.save({ session });
    await session.commitTransaction();

    const userResponse = targetUser.toObject();
    delete userResponse.password;
    delete userResponse.refreshToken;
    delete userResponse.resetPasswordToken;
    delete userResponse.verificationToken;

    res.status(200).json({
      success: true,
      message: "User marked for deletion successfully",
      user: mapIds(userResponse),
    });
  } catch (error) {
    await session.abortTransaction();
    console.error("Error deleting user:", error);
    next(error);
  } finally {
    session.endSession();
  }
});

/* -------------------------------------------------
   ✅ restoreUser (REQUIRED by routes)
------------------------------------------------- */
export const restoreUser = asyncHandler(async (req, res, next) => {
  const userId = req.params.id;
  const reqUserId = req.userId;

  if (!userId) {
    throw new HTTP422Error("User ID is required for restoration");
  }

  const reqUser = await User.findById(reqUserId);
  if (!reqUser) {
    throw new HTTP401Error("Unauthorized: Requesting user not found");
  }

  const isAdminUser = isAdmin(reqUser);

  if (!isAdminUser) {
    throw new HTTP401Error("Unauthorized: Only admin can restore users");
  }

  // Find user even if marked for deletion
  const targetUser = await User.findOne({
    _id: userId,
    includeDeleted: true,
  }).populate("vendor");

  if (!targetUser) {
    throw new HTTP404Error("User not found");
  }

  if (!targetUser.markedForDeletion) {
    throw new HTTP422Error("User is not marked for deletion");
  }

  const session = await User.startSession();
  session.startTransaction();
  try {
    targetUser.status = "active";
    targetUser.markedForDeletion = false;
    targetUser.deletionDate = null;
    await targetUser.save({ session });
    await session.commitTransaction();

    const userResponse = targetUser.toObject();
    delete userResponse.password;
    delete userResponse.refreshToken;
    delete userResponse.resetPasswordToken;
    delete userResponse.verificationToken;

    res.status(200).json({
      success: true,
      message: "User restored successfully",
      user: mapIds(userResponse),
    });
  } catch (error) {
    await session.abortTransaction();
    console.error("Error restoring user:", error);
    next(error);
  } finally {
    session.endSession();
  }
});
