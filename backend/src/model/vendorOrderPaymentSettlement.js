import mongoose from "mongoose";

const vendorOrderPaymentSettlementSchema = new mongoose.Schema(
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
            required: true,
            index: true
        },

        /* -----------------------------
           Financial breakdown
        ----------------------------- */

        grossAmount: {
            type: Number,
            required: true
            // total product amount vendor earned
        },

        commissionAmount: {
            type: Number,
            default: 0
        },

        logisticsDeduction: {
            type: Number,
            default: 0
        },

        refundDeduction: {
            type: Number,
            default: 0
        },

        adjustmentAmount: {
            type: Number,
            default: 0
            // manual adjustment (+/-)
        },

        netPayableAmount: {
            type: Number,
            required: true
            // gross - commission - logistics - refund + adjustment
        },

        /* -----------------------------
           Payment info
        ----------------------------- */

        payoutStatus: {
            type: String,
            enum: [
                "PENDING",
                "PROCESSING",
                "PAID",
                "FAILED",
                "CANCELLED"
            ],
            default: "PENDING",
            index: true
        },

        payoutMethod: {
            type: String,
            enum: [
                "BANK_TRANSFER",
                "WALLET",
                "CASH"
            ],
            default: "BANK_TRANSFER"
        },

        payoutReference: {
            type: String
            // bank txn id, esewa id, khalti id etc
        },

        payoutDate: {
            type: Date
        },

        /* -----------------------------
           Items included in settlement
        ----------------------------- */

        items: [{
            type: mongoose.Schema.Types.ObjectId,
            ref: "OrderItem"
        }],

        /* -----------------------------
           Audit
        ----------------------------- */

        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Admin"
        },

        notes: String

    },
    {
        timestamps: true
    }
);

/* -----------------------------
   Useful indexes
----------------------------- */

vendorOrderPaymentSettlementSchema.index({
    vendor: 1,
    payoutStatus: 1
});

vendorOrderPaymentSettlementSchema.index({
    vendorOrder: 1,
    payoutStatus: 1
});

export const VendorOrderPaymentSettlement =
    mongoose.model(
        "VendorOrderPaymentSettlement",
        vendorOrderPaymentSettlementSchema
    );