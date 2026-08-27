import mongoose from "mongoose";
import { PAYMENT_METHOD_VALUES, PAYMENT_STATUS_VALUES } from "../utils/ORDER_STATUS.constants.js";

// Each payment item links to an orderItem
const paymentItemSchema = new mongoose.Schema(
    {
        orderItemId: { type: mongoose.Schema.Types.ObjectId, ref: "OrderItem" },
        amount: { type: Number, required: true },
        paidAt: Date,
        refundedAt: Date,
    },
    { _id: false }
);

const customerPaymentSchema = new mongoose.Schema(
    {
        orderId: { type: mongoose.Schema.Types.ObjectId, ref: "Order", required: true },
        method: { type: String, enum: PAYMENT_METHOD_VALUES, required: true },
        status: { type: String, enum: PAYMENT_STATUS_VALUES, default: "pending" },
        currency: { type: String, default: "NPR" },
        amount: { type: Number, required: true },
        txnId: { type: String, trim: true, sparse: true },
        paidDate: Date,
        refundStatus: String,
        refundedAt: Date,
        remarks: String,
        reference: String,
        particulars: String,
        paymentMisc: mongoose.Schema.Types.Mixed,
        itemsPaid: [paymentItemSchema],
    },
    { timestamps: true }
);

customerPaymentSchema.pre("save", function () {
    if (this.status === "success" && !this.paidDate) this.paidDate = new Date();
});

customerPaymentSchema.index({ txnId: 1 });
customerPaymentSchema.index({ orderId: 1 });

export const CustomerPayment = mongoose.model("CustomerPayment", customerPaymentSchema);
