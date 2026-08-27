import mongoose from "mongoose";
import softDeleteFilter from "../plugins/softDeleteFilter.js"

const notificationSchema = new mongoose.Schema(
    {
        // Which user(s) this notification belongs to
        recipients: [
            {
                user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
                role: { type: String, enum: ["admin", "super_admin", "vendor_user", "vendor", "customer"], required: true },
                seen: { type: Boolean, default: false },
                readAt: { type: Date, default: null },
            },
        ],

        // Notification content
        title: { type: String, required: true, trim: true },
        message: { type: String, required: true, trim: true },

        // Context of notification
        type: {
            type: String,
            enum: ["order", "product", "payment", "user", "system", "promotion", "review", "vendor-document"],
            default: "system",
        },

        // Dynamic linking: actual URL paths can differ per portal
        redirect: {
            vendorUrl: { type: String, default: null },
            adminUrl: { type: String, default: null },
            customerUrl: { type: String, default: null },
        },

        // Related entity
        relatedModel: {
            type: String,
            enum: ["Order", "Product", "User", "Vendor", "None"],
            default: "None",
        },
        relatedId: { type: mongoose.Schema.Types.ObjectId, refPath: "relatedModel" },

        // Meta
        createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
        createdForVendor: { type: mongoose.Schema.Types.ObjectId, ref: "Vendor", default: null },

        // Read / delete tracking
        markedAsRead: { type: Boolean, default: false },
        markedForDeletion: { type: Boolean, default: false },
        deletionDate: { type: Date, default: null },

        expiresAt: { type: Date },
    },
    { timestamps: true }
);

notificationSchema.index({ "recipients.user": 1, "recipients.role": 1 });
notificationSchema.index({ relatedModel: 1, relatedId: 1 });
notificationSchema.plugin(softDeleteFilter);

export const Notification = mongoose.model("Notification", notificationSchema);
