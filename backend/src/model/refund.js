import mongoose from "mongoose";

/**
 * Refund Model - Tracks refunds at the order item level
 * Each refund record represents a refund request for a specific order item
 */

export const REFUND_STATUS = {
    PENDING: "pending",           // Refund requested but not processed
    PROCESSING: "processing",     // Refund is being processed
    COMPLETED: "completed",       // Refund has been completed
    FAILED: "failed",             // Refund failed
    CANCELLED: "cancelled"        // Refund was cancelled
};

export const REFUND_STATUS_VALUES = Object.values(REFUND_STATUS);

export const REFUND_REASON = {
    CANCELLATION: "cancellation",           // Order/item cancelled
    RETURN: "return",                       // Item returned
    DEFECTIVE: "defective",                 // Item was defective
    WRONG_ITEM: "wrong_item",               // Wrong item delivered
    PARTIAL_DELIVERY: "partial_delivery",   // Partial delivery issue
    OTHER: "other"
};

export const REFUND_REASON_VALUES = Object.values(REFUND_REASON);

const refundSchema = new mongoose.Schema(
    {

        refundScope: {
            type: String,
            enum: ["item", "order"],
            required: true,
            default: "item"
        },

        // Reference to the main order
        orderId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Order",
            required: true,
            index: true
        },

        // Human readable order ID for quick lookup 8 character code
        orderIdString: {
            type: String,
            required: true,
            index: true
        },

        // Reference to the vendor order
        vendorOrderId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "VendorOrder",
            required: function () {
                return this.refundScope === "item";
            }
        },

        // Reference to the specific order item being refunded
        orderItemId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "OrderItem",
            required: function () {
                return this.refundScope === "item";
            }
        },

        // Reference to the original payment this refund is against
        customerPaymentId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "CustomerPayment",
            required: true,
            index: true
        },

        // Product info snapshot (in case product is deleted later)
        productSnapshot: {
            type: {
                productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product" },
                variantId: { type: mongoose.Schema.Types.ObjectId },
                name: { type: String, required: true },
                sku: { type: String },
                quantity: { type: Number, required: true },
                pricePerUnit: { type: Number, required: true }
            },
            required: function () {
                return this.refundScope === "item";
            }
        },

        // Vendor info
        vendorId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Vendor",
            required: function () {
                return this.refundScope === "item";
            },
            index: true
        },

        // Customer who will receive refund
        customerId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
        },

        // Refund amount
        amount: {
            type: Number,
            required: true
        },

        // Currency
        currency: {
            type: String,
            default: "NPR"
        },

        // Refund status
        status: {
            type: String,
            enum: REFUND_STATUS_VALUES,
            default: REFUND_STATUS.PENDING,
            index: true
        },

        // Reason for refund
        reason: {
            type: String,
            enum: REFUND_REASON_VALUES,
            default: REFUND_REASON.CANCELLATION
        },

        // Additional notes/remarks
        remarks: {
            type: String,
            trim: true
        },

        // Original payment method (for reference)
        originalPaymentMethod: {
            type: String,
            required: true
        },

        // Original transaction ID from the payment (for easy lookup)
        originalTxnId: {
            type: String,
            trim: true,
            index: true
        },

        // Refund method (may differ from original payment)
        refundMethod: {
            type: String,
            trim: true
        },

        // Transaction ID for the refund (when processed)
        refundTxnId: {
            type: String,
            trim: true,
            sparse: true
        },


        // Timestamps
        requestedAt: {
            type: Date,
            default: Date.now
        },

        processedAt: {
            type: Date
        },

        completedAt: {
            type: Date
        },

        // Who processed the refund (admin user)
        processedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User"
        },
        // Add attachments for admin proof
        refundProofAttachments: [{
            url: {
                type: String,
                required: true
            },
            publicId: {
                type: String,
                required: true
            },
            resourceType: {
                type: String,
                required: true,
                default: 'raw'
            },
            type: {
                type: String,
                required: true,
                enum: ["Refund Proof",
                    "Receipt",
                    "Screenshot",
                    "Other"]
            },
            createdAt: {
                type: Date,
                default: Date.now
            },
            altText: {
                type: String,
                required: false
            }
        }],


        // Any additional metadata
        metadata: {
            type: mongoose.Schema.Types.Mixed
        }
    },
    {
        timestamps: true
    }
);

// Compound indexes for common queries
refundSchema.index({ orderId: 1, status: 1 });
refundSchema.index({ customerPaymentId: 1, status: 1 });
refundSchema.index({ vendorId: 1, status: 1 });
refundSchema.index({ customerId: 1, status: 1 });
refundSchema.index({ status: 1, requestedAt: -1 });

// Virtual for checking if refund is pending
refundSchema.virtual("isPending").get(function () {
    return this.status === REFUND_STATUS.PENDING;
});

// Virtual for checking if refund is completed
refundSchema.virtual("isCompleted").get(function () {
    return this.status === REFUND_STATUS.COMPLETED;
});

// Add auto audit virtual
refundSchema.virtual("isProofAttached").get(function () {
    return this.attachments && this.attachments.length > 0;
});


export const Refund = mongoose.model("Refund", refundSchema);
