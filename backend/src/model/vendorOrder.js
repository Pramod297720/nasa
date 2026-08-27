import mongoose from "mongoose";
import orderItemSchema from "./orderItem.js";
import { ORDER_STATUS, ORDER_STATUS_VALUES } from "../utils/ORDER_STATUS.constants.js";
const vendorOrderSchema = new mongoose.Schema(
    {
        user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        orderId: { type: mongoose.Schema.Types.ObjectId, ref: "Order", required: true },
        vendor: { type: mongoose.Schema.Types.ObjectId, ref: "Vendor" },
        items: [orderItemSchema],
        status: { type: String, enum: ORDER_STATUS_VALUES, default: ORDER_STATUS.AWAITING_PAYMENT.value },
        shippingCharges: { type: Number, default: 0 },
        logisticsInfo: { type: mongoose.Schema.Types.Mixed },
        orderOpen: { type: Boolean, default: true },
        orderClosedDate: Date,
    },
    { timestamps: true }
);

export const VendorOrder = mongoose.model("VendorOrder", vendorOrderSchema);
