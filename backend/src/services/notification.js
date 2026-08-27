import mongoose from "mongoose";
import { Notification } from "../model/notification.js";
import { User } from "../model/user.js";
import { getSystemUserId } from "../config/systemUser.js";

/**
 * Create a notification for users or vendors
 * @param {Object} notificationData
 * @returns {Promise<Notification>}
 */
export const createNotificationService = async (notificationData) => {
    const {
        title,
        message,
        relatedModel,
        relatedId,
        redirect,
        type = "system",
        createdBy,
        createdForVendor, // vendorId to notify all vendor users
        user, // specific single user
        role, // role for single user
    } = notificationData;

    // Basic validation
    if (!title || !message) {
        throw new Error("Notification must include a title and message.");
    }

    const recipients = [];

    // 1️⃣ Notify all users under a vendor
    if (createdForVendor) {
        const vendorId = mongoose.Types.ObjectId.isValid(createdForVendor)
            ? new mongoose.Types.ObjectId(createdForVendor)
            : createdForVendor;

        const vendorUsers = await User.find({ vendor: vendorId, status: "active" }).select("_id role");

        if (vendorUsers.length === 0) {
            console.warn(`No active users found for vendor: ${vendorId.toString()}`);
        }

        vendorUsers.forEach(u => {
            recipients.push({
                user: u._id,
                role: u.role || "vendor",
                seen: false,
                readAt: null,
            });
        });
    }

    // 2️⃣ Fallback: direct notification to a single user
    if (user && mongoose.Types.ObjectId.isValid(user)) {
        recipients.push({
            user,
            role: role || "customer",
            seen: false,
            readAt: null,
        });
    }

    if (recipients.length === 0) {
        throw new Error("No recipients found for this notification.");
    }

    // 3️⃣ Create and save the notification
    const notification = new Notification({
        recipients,
        title,
        message,
        type,
        redirect,
        relatedModel,
        relatedId,
        createdBy: createdBy || getSystemUserId(),
        createdForVendor: createdForVendor || null,
    });

    return await notification.save();
};
