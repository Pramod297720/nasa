import asyncHandler from "express-async-handler";
import bcrypt from "bcryptjs";
import dotenv from "dotenv";
import express from "express";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import Province from "../model/province.js";
import District from "../model/district.js";
import Municipality from "../model/municipality.js";
import { handleDuplicateKeyError } from "../helpers/mongoErrorHelper.js";

import {
  HTTP422Error,
  HTTP404Error,
  HTTP401Error,
  HTTP429Error,
} from "../errors/httpErrors.js";

import { isAdmin } from "../helpers/isAdminCheckHelper.js";
import { isAuth } from "../middleware/isAuth.js";
import {
  sendVerificationEmailService,
  sendPasswordResetEmailService,
} from "../services/mailService.js";
import { mapIds } from "../utils/mapIds.js";
import { validateDeliveryAddress } from "../services/address/deliveryAddressValidation.service.js";
import { updateUserSchema } from "../validators/userSchema.js";
import { User } from "../model/user.js";
import { Vendor } from "../model/vendor.js";
import { OAuth2Client } from "google-auth-library";

dotenv.config();

const router = express.Router();

// Load environment variables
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

const validateAndBuildAddress = async (address) => validateDeliveryAddress(address);


const client = new OAuth2Client(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  process.env.GOOGLE_REDIRECT_URI
);



router.get("/google", (req, res) => {
  const redirectUrl = client.generateAuthUrl({
    access_type: "offline",
    scope: ["email", "profile"],
    prompt: "select_account",
  });

  res.redirect(redirectUrl);
});


router.get("/google/callback", async (req, res, next) => {
  try {
    const { code } = req.query;

    const { tokens } = await client.getToken(code);
    client.setCredentials(tokens);

    const ticket = await client.verifyIdToken({
      idToken: tokens.id_token,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();

    const email = payload.email;
    const googleId = payload.sub;
    const name = payload.name;

    let user = await User.findOne({
      $or: [{ email }, { oauthId: googleId }],
    });

    if (!user) {
      user = await User.create({
        email,
        name,
        oauthProvider: "google",
        oauthId: googleId,
        verifiedDate: new Date(),
        status: "active",
      });
    } else {
      // link google if existing email user
      if (!user.oauthId) {
        user.oauthProvider = "google";
        user.oauthId = googleId;
        user.verifiedDate = user.verifiedDate || new Date();
        await user.save();
      }
    }

    const accessToken = jwt.sign(
      { userId: user.id },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    const refreshToken = jwt.sign(
      { userId: user.id },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    user.refreshToken = refreshToken;
    await user.save();

    // 🔥 Redirect to popup success page
    console.log(process.env.FRONTEND_URL);
    res.redirect(
      `${process.env.FRONTEND_URL}/google-success?accessToken=${accessToken}&refreshToken=${refreshToken}`
    );
  } catch (err) {
    next(err);
  }
});


// Register Route
router.post("/register", async (req, res, next) => {
  try {
    const { email, password, name, phone } = req.body;

    const existingUserEmail = await User.findOne({ email });
    if (existingUserEmail) {
      throw new HTTP422Error("User with this email already exists");
    }
    const existingUserPhone = await User.findOne({ phone });
    if (existingUserPhone) {
      throw new HTTP422Error("User with this phone number already exists");
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    // Generate a verification token
    const verificationToken = jwt.sign({ email }, JWT_SECRET, {
      expiresIn: "1h",
    });
    // Save the new user
    const newUser = new User({
      email,
      password: hashedPassword,
      name,
      phone,
      verificationToken,
      role: "customer",
    });
    await newUser.save();
    if (req.headers["x-portal"] === "ADMIN_PORTAL") {
      await sendVerificationEmailService(
        email,
        `${ADMIN_PORTAL_VERIFY_EMAIL_URL}?token=${verificationToken}`,
      );
    } else if (req.headers["x-portal"] === "USER_PORTAL") {
      await sendVerificationEmailService(
        email,
        `${USER_PORTAL_VERIFY_EMAIL_URL}?token=${verificationToken}`,
      );
    } else if (req.headers["x-portal"] === "VENDOR_PORTAL") {
      await sendVerificationEmailService(
        email,
        `${VENDOR_PORTAL_VERIFY_EMAIL_URL}?token=${verificationToken}`,
      );
    }
    res.status(201).json({ message: "User registered successfully" });
  } catch (error) {
    next(error);
  }
});

// resend Verification Email Route
router.post("/resend-verification-email", async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email) {
      throw new HTTP422Error("Email is required");
    }

    // Find the user by email
    const user = await User.findOne({ email });
    if (!user) {
      throw new HTTP404Error(
        "User with this email does not exist",
        [],
        "USER_NOT_FOUND",
      );
    }
    if (user.verifiedDate) {
      throw new HTTP422Error(
        "User email is already verified",
        [],
        "USER_ALREADY_VERIFIED",
      );
    }
    // Generate a new verification token
    const verificationToken = jwt.sign({ email }, JWT_SECRET, {
      expiresIn: "1h",
    });
    // Update the user with the new verification token
    user.verificationToken = verificationToken;
    user.verificationTokenSentAt = new Date(); // Set the time when the verification token was sent
    await user.save();
    // Send the verification email
    if (isAdmin(user)) {
      await sendVerificationEmailService(
        email,
        `${ADMIN_PORTAL_VERIFY_EMAIL_URL}?token=${verificationToken}`,
      );
    } else if (user.role === "customer") {
      await sendVerificationEmailService(
        email,
        `${USER_PORTAL_VERIFY_EMAIL_URL}?token=${verificationToken}`,
      );
    } else if (user.role === "vendor_user") {
      await sendVerificationEmailService(
        email,
        `${VENDOR_PORTAL_VERIFY_EMAIL_URL}?token=${verificationToken}`,
      );
    }
    res.status(200).json({ message: "Verification email sent successfully" });
  } catch (error) {
    if (error instanceof HTTP422Error || error instanceof HTTP404Error) {
      return next(error);
    }
    console.error("Error in resend verification email:", error);
    next(new HTTP422Error("Failed to resend verification email"));
  }
});

router.post("/resend-vendor-verification-email", async (req, res, next) => {
  try {
    const { vendorEmail } = req.body;
    if (!vendorEmail) {
      throw new HTTP422Error("Vendor email is required");
    }
    // Find the vendor by email
    const vendor = await Vendor.findOne({ vendorEmail });
    if (!vendor) {
      throw new HTTP404Error("Vendor with this email does not exist");
    }
    if (vendor.verifiedDate) {
      throw new HTTP422Error(
        "Vendor email is already verified",
        [],
        "VENDOR_ALREADY_VERIFIED",
      );
    }

    const FIVE_MINUTES = 5 * 60 * 1000;
    if (
      vendor.verificationTokenSentAt &&
      Date.now() - vendor.verificationTokenSentAt.getTime() < FIVE_MINUTES
    ) {
      throw new HTTP429Error(
        "You can request another password reset in a few minutes.",
        null,
        "RESET_TOO_SOON",
      );
    }
    // Generate a new verification token
    const verificationToken = jwt.sign({ vendorEmail }, JWT_SECRET, {
      expiresIn: "1h",
    });
    // Update the vendor with the new verification token
    vendor.verificationToken = verificationToken;
    vendor.verificationTokenSentAt = new Date(); // Set the time when the verification token
    // was sent
    console.log("New vendor verification token:", verificationToken);
    await vendor.save();
    // Send the verification email
    await sendVerificationEmailService(
      vendorEmail,
      `${VENDOR_PORTAL_VERIFY_VENDOR_EMAIL_URL}?token=${verificationToken}`,
    );
    res
      .status(200)
      .json({ message: "Vendor verification email sent successfully" });
  } catch (error) {
    if (error instanceof HTTP422Error || error instanceof HTTP404Error) {
      return next(error);
    }
    console.error("Error in resend vendor verification email:", error);
    next(new HTTP422Error("Failed to resend vendor verification email"));
  }
});

// Verify Email Route
router.get("/verify-email", async (req, res, next) => {
  try {
    const { token } = req.query;
    console.log("Verification token:", token);
    if (!token) {
      throw new HTTP404Error("Verification token is required");
    }

    // Verify the token
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await User.findOne({ email: decoded.email });

    if (!user) {
      throw new HTTP404Error("Invalid verification token");
    }
    if (user.verifiedDate) {
      throw new HTTP422Error(
        "User email is already verified",
        [],
        "USER_ALREADY_VERIFIED",
      );
    }
    if (token !== user.verificationToken) {
      throw new HTTP404Error("Invalid verification token");
    }
    // Update user to mark email as verified
    user.verificationToken = null; // Clear the verification resetToken
    user.verifiedDate = new Date(); // Set the verified date
    user.status = "active"; // Set user status to active
    await user.save();
    res
      .status(200)
      .json({ message: "Email verified successfully", success: true });
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      return next(new HTTP404Error("Verification token has expired"));
    }
    if (error.name === "JsonWebTokenError") {
      return next(new HTTP404Error("Invalid verification token"));
    }
    next(error);
  }
});

// Verfiy Vendor Email Route
router.get("/verify-vendor-email", async (req, res, next) => {
  try {
    const { token } = req.query;
    console.log("Verification token:", token);
    if (!token) {
      throw new HTTP404Error("Verification token is required");
    }

    // Verify the token
    const decoded = jwt.verify(token, JWT_SECRET);
    console.log("Decoded token:", decoded);
    const vendor = await Vendor.findOne({ verificationToken: token });

    if (!vendor) {
      throw new HTTP404Error("Invalid verification token");
    }
    if (vendor.verifiedDate) {
      throw new HTTP422Error(
        "Vendor email is already verified",
        [],
        "VENDOR_ALREADY_VERIFIED",
      );
    }
    if (token !== vendor.verificationToken) {
      throw new HTTP404Error("Invalid verification token");
    }
    // Update vendor to mark email as verified
    vendor.verificationToken = null; // Clear the verification resetToken
    vendor.verifiedDate = new Date(); // Set the verified date
    vendor.status = "active"; // Set user status to active
    await vendor.save();
    res
      .status(200)
      .json({ message: "Vendor email verified successfully", success: true });
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      return next(new HTTP404Error("Verification token has expired"));
    }
    if (error.name === "JsonWebTokenError") {
      return next(new HTTP404Error("Invalid verification token"));
    }
    next(error);
  }
});

router.post("/login", async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Find the user by email
    const user = await User.findOne({
      email,
    });
    if (!user) {
      throw new HTTP404Error("User not found");
    }
    if (!user.verifiedDate) {
      throw new HTTP401Error(
        "Please verify your email before logging in.",
        "EMAIL_NOT_VERIFIED",
      );
    }
    if (!user) {
      throw new HTTP404Error("User not found");
    }

    if (!user.password) {
      throw new HTTP401Error("Login failed. Login with Google instead.");
    }
    if (user.status === "inactive") {
      throw new HTTP401Error(
        "Your account is inactive. Please contact support.",
      );
    }
    if (!user.verifiedDate) {
      throw new HTTP401Error("Please verify your email before logging in.");
    }
    // Compare passwords
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      throw new HTTP401Error("Invalid credentials");
    }

    // Generate JWT token
    const accessToken = jwt.sign({ userId: user.id }, JWT_SECRET, {
      expiresIn: "1d",
    });
    const refreshToken = jwt.sign({ userId: user.id }, JWT_SECRET, {
      expiresIn: "7d",
    });

    const updatedUser = await User.findByIdAndUpdate(
      user.id,
      { refreshToken },
      { new: true },
    );
    const returnUser = {
      ...updatedUser.toObject(),
      password: undefined,
      refreshToken: undefined,
    };

    res
      .status(200)

      .json({
        accessToken: {
          token: accessToken,
          expiresIn: 1 * 60 * 60, // 1 hour
        },
        refreshToken: {
          token: refreshToken,
          expiresIn: 7 * 24 * 60 * 60, // 7 days
        },
        message: "Login successful",
        user: mapIds(returnUser),
      });
  } catch (error) {
    console.error(error);
    next(error);
  }
});

router.post("/vendor-login", async (req, res, next) => {
  try {
    console.log("Login request received:", req.body);
    const { email, password } = req.body;

    // Find the user by email
    const user = await User.findOne({
      email,
    }).populate("vendor");
    if (!user) {
      throw new HTTP404Error("User not found");
    }
    if (!user.verifiedDate) {
      throw new HTTP401Error(
        "Please verify your email before resetting the password.",
        "EMAIL_NOT_VERIFIED",
      );
    }
    if (!user) {
      throw new HTTP404Error("User not found");
    }

    if (!user.password) {
      throw new HTTP401Error("Login failed. Login with Google instead.");
    }
    if (user.status === "inactive") {
      throw new HTTP401Error(
        "Your account is inactive. Please contact support.",
      );
    }
    if (!user.verifiedDate) {
      throw new HTTP401Error("Please verify your email before logging in.");
    }
    // Compare passwords
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      throw new HTTP401Error("Invalid credentials");
    }
    if (user.role !== "vendor_user") {
      throw new HTTP401Error(
        "You are not authorized to login as a vendor user",
      );
    }

    // Generate JWT token
    const accessToken = jwt.sign({ userId: user.id }, JWT_SECRET, {
      expiresIn: "1h",
    });
    // 1 minute
    const refreshToken = jwt.sign({ userId: user.id }, JWT_SECRET, {
      expiresIn: "7d",
    });

    const updatedUser = await User.findByIdAndUpdate(
      user.id,
      { refreshToken },
      { new: true },
    );

    const returnUser = {
      ...updatedUser.toObject(),
      vendor: user.vendor
        ? {
          _id: user.vendor.id,
          vendorName: user.vendor.vendorName,
          vendorEmail: user.vendor.vendorEmail,
          vendorPhone: user.vendor.vendorPhone,
          verifiedDate: user.vendor.verifiedDate,
          status: user.vendor.status,
          documents: user.vendor.documents,
          vendorProfileCompleted: user.vendor.vendorProfileCompleted,
        }
        : null,
      password: undefined,
      refreshToken: undefined,
    };
    // Send the response with the tokens and user data

    res.status(200).json({
      accessToken: {
        token: accessToken,
        expiresIn: 1 * 60 * 60, // 1 hour
      },
      refreshToken: {
        token: refreshToken,
        expiresIn: 7 * 24 * 60 * 60, // 7 days
      },
      message: "Login successful",
      user: mapIds(returnUser),
    });
  } catch (error) {
    console.error(error);
    next(error);
  }
});

router.post("/admin-login", async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Find the user by email
    const user = await User.findOne({
      email,
      oauthProvider: null,
      oauthId: null,
    });
    if (!user) {
      throw new HTTP404Error("User not found");
    }

    if (!user.verifiedDate) {
      throw new HTTP401Error(
        "Please verify your email before logging in.",
        "EMAIL_NOT_VERIFIED",
      );
    }
    if (user.status !== "active") {
      throw new HTTP401Error(
        "Your account is not active. Please contact support.",
      );
    }
    // Compare passwords
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      throw new HTTP401Error("Invalid credentials");
    }
    if (!isAdmin(user)) {
      throw new HTTP401Error("You are not authorized to login as a admin");
    }

    // Generate JWT token
    const accessToken = jwt.sign({ userId: user.id }, JWT_SECRET, {
      expiresIn: "1h",
    });
    const refreshToken = jwt.sign({ userId: user.id }, JWT_SECRET, {
      expiresIn: "7d",
    });

    const updatedUser = await User.findByIdAndUpdate(
      user.id,
      { refreshToken },
      { new: true },
    );
    const returnUser = {
      ...updatedUser.toObject(),
      password: undefined,
      refreshToken: undefined,
    };

    res.status(200).json({
      accessToken: {
        token: accessToken,
        expiresIn: 1 * 60 * 60, // 1 hour
      },
      refreshToken: {
        token: refreshToken,
        expiresIn: 7 * 24 * 60 * 60, // 7 days
      },
      message: "Login successful",
      user: mapIds(returnUser),
    });
  } catch (error) {
    console.error(error);
    next(error);
  }
});

router.post(
  "/vendor-register",
  asyncHandler(async (req, res, next) => {
    const {
      name,
      email,
      phone,
      password,
      vendorName,
      vendorEmail,
      vendorPhone,
    } = req.body;

    // Pre-checks (still rely on unique indexes for race safety)
    const [
      existingUserEmail,
      existingUserPhone,
      existingVendorEmail,
      existingVendorPhone,
    ] = await Promise.all([
      User.findOne({ email }),
      User.findOne({ phone }),
      Vendor.findOne({ vendorEmail }),
      Vendor.findOne({ vendorPhone }),
    ]);

    if (existingUserEmail)
      throw new HTTP422Error("User with this email already exists");
    if (existingUserPhone)
      throw new HTTP422Error("User with this phone number already exists");
    if (existingVendorEmail)
      throw new HTTP422Error("Vendor with this email already exists");
    if (existingVendorPhone)
      throw new HTTP422Error("Vendor with this phone number already exists");

    const hashedPassword = await bcrypt.hash(password, 10);
    const userVerificationToken = jwt.sign({ email }, JWT_SECRET, {
      expiresIn: "1h",
    });
    const vendorVerificationToken = jwt.sign({ vendorEmail }, JWT_SECRET, {
      expiresIn: "1h",
    });

    const session = await mongoose.startSession();
    let savedUser, savedVendor;

    try {
      await session.withTransaction(async () => {
        const newUser = new User({
          email,
          password: hashedPassword,
          name,
          phone,
          verificationToken: userVerificationToken,
          role: "vendor_user",
          verifiedDate: new Date(),
          status: "active",
        });
        savedUser = await newUser.save({ session });

        const newVendor = new Vendor({
          vendorName,
          vendorEmail,
          vendorPhone,
          accountManager: savedUser.id,
          vendorUsers: [savedUser.id],
          verificationToken: vendorVerificationToken,
        });
        savedVendor = await newVendor.save({ session });

        // Link user to vendor inside the same transaction
        savedUser.vendor = savedVendor.id;
        await savedUser.save({ session });
      });

      session.endSession();

      // Send emails AFTER commit
      await Promise.all([
        sendVerificationEmailService(
          vendorEmail,
          `${VENDOR_PORTAL_VERIFY_VENDOR_EMAIL_URL}?token=${vendorVerificationToken}`,
        ),
      ]);

      res.status(201).json({ message: "Vendor registered successfully" });
    } catch (err) {
      session.endSession();

      if (err.code === 11000) {
        return next(
          new HTTP422Error("Duplicate key: email or phone already exists"),
        );
      }

      console.error("Error in vendor registration:", err);
      return next(new HTTP422Error("Failed to register vendor"));
    }
  }),
);

// Forgot Password Route
router.post("/forgot-password", async (req, res, next) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });
    const acknowledgement = "If an account matches this email, we will send a password reset link shortly.";

    // Do not disclose whether an account exists. Possession of the mailbox is
    // sufficient verification for a password reset, including older accounts
    // that do not have verifiedDate populated.
    if (!user) return res.status(200).json({ message: acknowledgement });

    const FIVE_MINUTES = 5 * 60 * 1000;
    if (
      user.resetPasswordSentAt &&
      Date.now() - user.resetPasswordSentAt.getTime() < FIVE_MINUTES
    ) {
      throw new HTTP429Error(
        "You can request another password reset in a few minutes.",
        null,
        "RESET_TOO_SOON",
      );
    }

    const resetToken = jwt.sign({ email: user.email }, JWT_SECRET, {
      expiresIn: "1h",
    });

    await User.updateOne(
      { _id: user._id },
      { $set: { resetPasswordToken: resetToken } }
    );

    if (isAdmin(user)) {
      await sendPasswordResetEmailService(
        email,
        `${ADMIN_PORTAL_PASSWORD_RESET_URL}?token=${resetToken}`,
      );
    } else if (user.role === "customer") {
      await sendPasswordResetEmailService(
        email,
        `${USER_PORTAL_PASSWORD_RESET_URL}?token=${resetToken}`,
      );
    } else if (user.role === "vendor_user") {
      await sendPasswordResetEmailService(
        email,
        `${VENDOR_PORTAL_PASSWORD_RESET_URL}?token=${resetToken}`,
      );
    } else {
      throw new Error(`Unsupported user role for password reset: ${user.role}`);
    }

    // Start the cooldown only after the mail provider accepts the message.
    await User.updateOne(
      { _id: user._id },
      { $set: { resetPasswordSentAt: new Date() } }
    );

    return res
      .status(200)
      .json({ message: acknowledgement });
  } catch (error) {
    console.error("Forgot password error:", error);
    if (
      error instanceof HTTP429Error
    ) {
      return next(error);
    }
    return next(new HTTP422Error("Failed to send password reset email"));
  }
});

// Password Reset Route
router.post("/reset-password", async (req, res, next) => {
  const { token, newPassword } = req.body;

  try {
    if (!token || !newPassword) {
      throw new HTTP422Error("Token and new password are required");
    }

    // Verify token
    const decoded = jwt.verify(token, JWT_SECRET);

    const user = await User.findOne({
      email: decoded.email,
      status: { $ne: "inactive" },
    });
    if (!user) {
      throw new HTTP404Error("User not found");
    }
    console.log("User found: ", user.resetPasswordToken);
    console.log("Provided token: ", token);
    if (!user.resetPasswordToken || user.resetPasswordToken !== token) {
      throw new HTTP401Error("Invalid or expired password reset token");
    }

    // Hash and save new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    user.password = hashedPassword;
    user.resetPasswordToken = null; // Clear token after use
    await user.save();

    return res.status(200).json({ message: "Password reset successfully" });
  } catch (error) {
    console.error("Password reset error:", error);

    if (error.name === "TokenExpiredError") {
      return res
        .status(400)
        .json({ error: "Password reset token has expired" });
    }
    if (error.name === "JsonWebTokenError") {
      return res.status(400).json({ error: "Invalid password reset token" });
    }
    if (
      error instanceof HTTP404Error ||
      error instanceof HTTP401Error ||
      error instanceof HTTP422Error
    ) {
      return res.status(error.statusCode || 400).json({ error: error.message });
    }

    return res.status(500).json({ error: "Failed to reset password" });
  }
});

// Refresh Token Route
// router.post('/refresh-token', async (req, res, next) => {
//   try {
//     console.log('Refresh token request received');
//     const refreshToken = req.body.refreshToken;
//     if (!refreshToken) {
//       throw new HTTP401Error('No refresh token provided');
//     }
//     // Verify the refresh token
//     const decoded = jwt.verify(refreshToken, JWT_SECRET);
//     const userId = decoded.userId;
//     console.log("Decoded user ID from refresh token:", userId);
//     const user = await User.findById(userId);
//     if (!user || user.refreshToken !== refreshToken) {
//       res.clearCookie("refreshToken", {
//         httpOnly: false,
//         secure: true,
//         sameSite: "none",
//       });
//       throw new HTTP401Error("Invalid refresh token", 'INVALID_REFRESH_TOKEN');
//     }

//     // Generate new access token
//     const accessToken = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '1h' });
//     console.log('New access token generated:', accessToken);
//     const returnUser = {
//       ...user.toObject(),
//       password: undefined,
//       refreshToken: undefined,
//     }
//     // Send the new access token in the response

//     res.status(200)
//       .json({
//         accessToken: {
//           token: accessToken,
//           expiresIn: 1 * 60 * 60, // 1 hour
//         },
//         message: 'Access token refreshed successfully',
//         user: mapIds(returnUser),
//       });
//   } catch (error) {
//     console.error('Error verifying refresh token:', error);
//     next(error);
//   }
// });

router.post("/refresh-token", async (req, res, next) => {
  try {
    console.log("Refresh token request received");
    const refreshToken = req.body.refreshToken;

    if (!refreshToken) {
      // No token provided → delete cookies anyway
      res.clearCookie("refreshToken", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: process.env.NODE_ENV === "production" ? "None" : "Lax",

        path: "/",
      });
      res.clearCookie("accessToken", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",

        sameSite: process.env.NODE_ENV === "production" ? "None" : "Lax",

        path: "/",
      });
      throw new HTTP401Error("No refresh token provided");
    }

    // Verify the refresh token
    const decoded = jwt.verify(refreshToken, JWT_SECRET);
    const userId = decoded.userId;
    console.log("Decoded user ID from refresh token:", userId);

    const user = await User.findById(userId);
    if (!user || user.refreshToken !== refreshToken) {
      // Invalid token → delete cookies
      res.clearCookie("refreshToken", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: process.env.NODE_ENV === "production" ? "None" : "Lax",

        path: "/",
      });
      res.clearCookie("accessToken", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: process.env.NODE_ENV === "production" ? "None" : "Lax",

        path: "/",
      });
      throw new HTTP401Error("Invalid refresh token", "INVALID_REFRESH_TOKEN");
    }

    // Generate new access token
    const accessToken = jwt.sign({ userId: user.id }, JWT_SECRET, {
      expiresIn: "1h",
    });
    console.log("New access token generated:", accessToken);

    const returnUser = {
      ...user.toObject(),
      password: undefined,
      refreshToken: undefined,
    };

    res.status(200).json({
      accessToken: {
        token: accessToken,
        expiresIn: 1 * 60 * 60, // 1 hour
      },
      message: "Access token refreshed successfully",
      user: mapIds(returnUser),
    });
  } catch (error) {
    console.error("Error verifying refresh token:", error);

    // Optional: delete cookies on any unexpected error
    res.clearCookie("refreshToken", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: process.env.NODE_ENV === "production" ? "None" : "Lax",

      path: "/",
    });
    res.clearCookie("accessToken", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: process.env.NODE_ENV === "production" ? "None" : "Lax",

      path: "/",
    });

    next(error);
  }
});

router.get("/me", isAuth, async (req, res, next) => {
  try {
    const userId = req.userId;
    const user = await User.findById(userId)
      .select("-password -refreshToken")
      .populate("vendor")
      .populate([
        { path: "addresses.province", select: "_id name", },
        { path: "addresses.district", select: "_id name", },
        { path: "addresses.municipality", select: "_id name", },
      ])
      .lean({ virtuals: true });

    if (!user) {
      throw new HTTP404Error("User not found");
    }
    res.status(200).json({
      message: "User data fetched successfully",
      user: mapIds(user),
    });
  } catch (error) {
    console.error("Error fetching user data:", error);
    next(error);
  }
});

router.put("/me", isAuth, async (req, res, next) => {
  try {
    const reqUserId = req.userId;
    const user = await User.findById(reqUserId);
    if (!user) {
      throw new HTTP401Error("Unauthorized: User not found");
    }

    const parsed = updateUserSchema.safeParse(req.body);
    console.log("Parsed update data:", parsed);
    if (!parsed.success) {
      console.error("Validation failed:", parsed.error);
      throw new HTTP422Error(
        parsed.error.errors
          .map((e) => `${e.message} at ${e.path.join(".")}`)
          .join(", "),
      );
    }

    const { name, phone, addresses, gender, dateOfBirth, panNumber } =
      parsed.data;

    let processedAddresses = undefined;
    if (addresses !== undefined) {
      if (!Array.isArray(addresses)) {
        throw new HTTP422Error("addresses must be an array");
      }
      processedAddresses = await Promise.all(
        addresses.map(async (addr) => {
          const normalized = await validateAndBuildAddress(addr);
          const existing = user.addresses.id(addr._id);
          // Profile saves may edit delivery details but can never choose the default.
          return {
            ...normalized,
            ...(existing ? { _id: existing._id, isDefault: existing.isDefault } : { isDefault: false }),
          };
        }),
      );
    }

    const updatedUser = await User.findByIdAndUpdate(
      reqUserId,
      {
        name: name ?? user.name,
        phone: phone ?? user.phone,
        addresses: processedAddresses ?? user.addresses,
        gender: gender ?? user.gender,
        dateOfBirth: dateOfBirth ?? user.dateOfBirth,
        panNumber: panNumber ?? user.panNumber,
      },
      { new: true, runValidators: true },
    );

    if (!updatedUser) {
      throw new HTTP404Error("User not found after update");
    }

    res.status(200).json({
      success: true,
      message: "Profile updated successfully.",
      data: mapIds(updatedUser),
    });
  } catch (error) {
    // Reusable duplicate key error handler

    try {
      handleDuplicateKeyError(error, {
        panNumber: "PAN number already exists",
      });
    } catch (dupErr) {
      return next(dupErr);
    }
    console.error("Error updating profile:", error);
    next(error);
  }
});

// Logout Route
router.post("/logout", isAuth, async (req, res, next) => {
  try {
    const userId = req.userId;
    const logoutUser = await User.findById(userId);

    // Clear cookies
    res.clearCookie("accessToken", {
      httpOnly: false,
      secure: process.env.NODE_ENV === "production",
      sameSite: process.env.NODE_ENV === "production" ? "None" : "Lax",
    });
    res.clearCookie("refreshToken", {
      httpOnly: false,
      secure: process.env.NODE_ENV === "production",
      sameSite: process.env.NODE_ENV === "production" ? "None" : "Lax",
    });

    // Update user to clear refresh token
    await User.findByIdAndUpdate(userId, { refreshToken: null });

    res.status(200).json({ message: "Logged out successfully" });
  } catch (error) {
    console.error("Error during logout:", error);
    next(error);
  }
});
export default router;
