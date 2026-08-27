import mongoose from "mongoose";
import {
    PAYMENT_STATUS_VALUES,
    LOGISTICS_STATUS_VALUES,
    CANCELLATION_STATUS_VALUES,
    RETURN_STATUS_VALUES,
    EXCHANGE_STATUS_VALUES,
} from "../utils/ORDER_STATUS.constants.js";

const orderItemSchema = new mongoose.Schema(
    {
        vendorOrderId: { type: mongoose.Schema.Types.ObjectId, ref: "VendorOrder", required: true },
        product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
        variant: { type: mongoose.Schema.Types.ObjectId, default: null },
        quantity: { type: Number, required: true },
        nameSnapshot: String,
        skuSnapshot: String,
        priceAtPurchase: { type: Number, required: true },
        paymentStatus: { type: String, enum: PAYMENT_STATUS_VALUES, default: "pending" },
        logisticsStatus: { type: String, enum: LOGISTICS_STATUS_VALUES, default: "pending" },
        vendor: { type: mongoose.Schema.Types.ObjectId, ref: "Vendor", required: true },

        // Cancellation (entire item)
        cancellation: {
            requested: { type: Boolean, default: false },
            status: { type: String, enum: CANCELLATION_STATUS_VALUES },
            reason: String,
            requestedAt: Date,
            completedAt: Date,
        },

        // Return / Refund
        return: {
            hasReturn: { type: Boolean, default: false },
            status: { type: String, enum: RETURN_STATUS_VALUES },
            reason: String,
            requestedAt: Date,
            pickedUpAt: Date,
            receivedAt: Date,
            refundedAt: Date,
            approvedAt: Date,
            approvedReason: String,
            rejectedAt: Date,
            rejectedReason: String,
            logisticsInfo: {
                name: { type: String, default: "" },
                phone: { type: String, default: "" },
                address: { type: String, default: "" },
                codCharge: { type: Number, default: 0 },
                fromBranch: { type: String, default: "" },
                toBranch: { type: String, default: "" },
                deliveryType: { type: String, default: "Door2Door" },
                weightKg: { type: Number, default: 1 },
                packageName: { type: String, default: "" },
                vrefId: { type: String, default: "" },
                instruction: { type: String, default: "" },
                phone2: { type: String, default: "" },
                ncmOrderId: { type: Number },
                ncmCreatedAt: { type: Date },
                ncmResponse: {
                    message: { type: String },
                    deliveryCharge: { type: Number },
                    deliveryType: { type: String }
                }
            }
        },

        // Exchange
        exchange: {
            requested: { type: Boolean, default: false },
            status: { type: String, enum: EXCHANGE_STATUS_VALUES },
            reason: String,
            requestedAt: Date,
            replacementOrderItem: { type: mongoose.Schema.Types.ObjectId },
            completedAt: Date,
        },
    },
    { timestamps: true }
);

export default orderItemSchema;
