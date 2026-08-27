// controllers/notification.js



import asyncHandler from "express-async-handler";
import { Notification } from "../model/notification.js";
import { mapIds } from "../utils/mapIds.js";
import mongoose from "mongoose";
import { User } from "../model/user.js";


export const getNotifications = asyncHandler(async (req, res) => {
    const { page = 1, size = 10, status } = req.query;
    const limit = Number.parseInt(size);
    const skip = (Number.parseInt(page) - 1) * limit;

    const userId = req.userId;

    if (!userId) {
        return res.status(401).json({
            success: false,
            message: "User not authenticated"
        });
    }

    const user = await User.findById(userId).populate('vendor');
    console.log('User fetched for notifications:', user);

    if (!user) {
        return res.status(404).json({
            success: false,
            message: "User not found"
        });
    }

    const vendorId = (user.role === "vendor_user" || user.role === "vendor") ? user.vendor._id : null;


    // Build base filter - convert to ObjectId
    const userObjectId = new mongoose.Types.ObjectId(userId);
    const filter = {
        "recipients.user": userObjectId,
        markedForDeletion: false,
    };

    // Optionally filter by vendor (OR condition - either for this vendor OR not vendor-specific)
    if (vendorId) {
        const vendorObjectId = new mongoose.Types.ObjectId(vendorId);
        filter.$or = [
            { createdForVendor: vendorObjectId },
            { createdForVendor: null }
        ];
    }


    // Read/unread filter
    if (status === "read") {
        filter["recipients.readAt"] = { $ne: null };
    } else if (status === "unread") {
        filter["recipients.readAt"] = null;
    }


    // Build unread filter (same as base filter but with readAt = null)
    const unreadFilter = {
        "recipients.user": userObjectId,
        "recipients.readAt": null,
        markedForDeletion: false,
    };
    if (vendorId) {
        const vendorObjectId = new mongoose.Types.ObjectId(vendorId);
        unreadFilter.$or = [
            { createdForVendor: vendorObjectId },
            { createdForVendor: null }
        ];
    }

    const [notifications, totalRecords, unreadCount] = await Promise.all([
        Notification.find(filter)
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .lean(),
        Notification.countDocuments(filter),
        Notification.countDocuments(unreadFilter),
    ]);

    console.log('🔍 Notifications found:', notifications.length);
    console.log('🔍 Total records:', totalRecords);
    console.log('🔍 Unread count:', unreadCount);
    console.log('🔍 First notification (if any):', notifications[0]);

    res.status(200).json({
        success: true,
        message: "Notifications fetched successfully",
        pagination: {
            page: Number(page),
            size: Number(size),
            totalRecords,
            totalPages: Math.ceil(totalRecords / limit),
        },
        unreadCount,
        data: mapIds(notifications),
    });
});


export const markNotificationAsRead = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const userId = req.userId;

    if (!userId) {
        return res.status(401).json({
            success: false,
            message: "User not authenticated"
        });
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({
            success: false,
            message: "Invalid notification ID"
        });
    }

    const userObjectId = new mongoose.Types.ObjectId(userId);

    // Find the notification and update the recipient's readAt and seen
    const notification = await Notification.findOneAndUpdate(
        {
            _id: id,
            "recipients.user": userObjectId,
            markedForDeletion: false
        },
        {
            $set: {
                "recipients.$.readAt": new Date(),
                "recipients.$.seen": true
            }
        },
        { new: true }
    );

    if (!notification) {
        return res.status(404).json({
            success: false,
            message: "Notification not found"
        });
    }

    res.status(200).json({
        success: true,
        message: "Notification marked as read",
        data: mapIds(notification)
    });
});