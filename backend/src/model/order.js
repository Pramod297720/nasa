import mongoose from "mongoose";
import { ORDER_STATUS_VALUES } from "../utils/ORDER_STATUS.constants.js";

const orderSchema = new mongoose.Schema(
    {
        user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        orderId: { type: String, unique: true, minlength: 8, maxlength: 8 },
        vendorOrders: [{ type: mongoose.Schema.Types.ObjectId, ref: "VendorOrder" }],
        totalAmount: { type: Number, required: true },
        status: { type: String, enum: ORDER_STATUS_VALUES, default: "pending" },
        customerPayments: [{ type: mongoose.Schema.Types.ObjectId, ref: "CustomerPayment" }],
        totalPaid: { type: Number, default: 0 },
        totalRefunded: { type: Number, default: 0 },
        shippingAddress: {
            fullName: { type: String, required: true },
            phone1: { type: String, required: true },
            phone2: { type: String, required: false },
            postalCode: { type: String, required: false }, // User sample had "44600"
            area: { type: String, required: true },
            landmark: { type: String, required: true },
            province: { type: mongoose.Schema.Types.ObjectId, ref: "Province", required: true },
            district: { type: mongoose.Schema.Types.ObjectId, ref: "District", required: true },
            municipality: { type: mongoose.Schema.Types.ObjectId, ref: "Municipality", required: true },
            type: { type: String, enum: ["home", "office", "billing", "other"], required: true },
        },
        logistics: {
            courier: { type: String, required: true, default: "NCM" },
            destinationBranch: { type: mongoose.Schema.Types.ObjectId, ref: "NcmBranch", required: true },
            destinationBranchCode: { type: String, required: true },
            destinationBranchName: { type: String, required: true },
            shippingZone: { type: String, default: "standard" },
        },
        orderDate: { type: Date, default: Date.now },
    },
    { timestamps: true }
);

orderSchema.index({ "logistics.destinationBranch": 1, orderDate: -1 });

// Auto-generate 8-character orderId
orderSchema.pre("save", async function (next) {
    if (!this.orderId) {
        const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
        let orderId, isUnique = false;
        while (!isUnique) {
            orderId = Array.from({ length: 8 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
            const existing = await mongoose.model("Order").findOne({ orderId });
            if (!existing) isUnique = true;
        }
        this.orderId = orderId;
    }
    next();
});

// Virtual for remaining amount
orderSchema.virtual("remainingAmount").get(function () {
    return (this.totalAmount || 0) - (this.totalPaid || 0) + (this.totalRefunded || 0);
});

orderSchema.set('toJSON', { virtuals: true });
orderSchema.set('toObject', { virtuals: true });

export const Order = mongoose.model("Order", orderSchema);