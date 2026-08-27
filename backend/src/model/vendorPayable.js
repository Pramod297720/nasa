import mongoose from "mongoose";

const vendorPayableSchema = new mongoose.Schema(
    {
        vendor: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Vendor",
            required: true,
            index: true
        },

        vendorOrder: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "VendorOrder",
            required: true,
            index: true
        },

        order: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Order",
            required: true
        },

        orderItem: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "OrderItem"
        },

        /* Earnings */

        grossAmount: {
            type: Number,
            required: true
        },

        commissionAmount: {
            type: Number,
            default: 0
        },

        logisticsCost: {
            type: Number,
            default: 0
        },

        refundAmount: {
            type: Number,
            default: 0
        },

        netPayableAmount: {
            type: Number,
            required: true
        },

        /* Settlement tracking */

        settledAmount: {
            type: Number,
            default: 0
        },

        remainingAmount: {
            type: Number,
            required: true
        },

        payableStatus: {
            type: String,
            enum: [
                "PENDING",
                "PARTIALLY_SETTLED",
                "SETTLED",
                "ON_HOLD"
            ],
            default: "PENDING",
            index: true
        },

        eligibleForSettlement: {
            type: Boolean,
            default: false
        },

        eligibleAt: {
            type: Date
        },

        /* Reference to settlements */

        settlements: [{
            type: mongoose.Schema.Types.ObjectId,
            ref: "VendorOrderPaymentSettlement"
        }],

        notes: String

    },
    {
        timestamps: true
    }
);

/* Indexes */

vendorPayableSchema.index({
    vendor: 1,
    payableStatus: 1
});

vendorPayableSchema.index({
    vendorOrder: 1
});

export const VendorPayable =
    mongoose.model(
        "VendorPayable",
        vendorPayableSchema
    );