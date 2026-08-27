import mongoose from "mongoose";

const ncmOrderSchema = new mongoose.Schema(
    {
        ncmOrderId: { type: String, required: true, unique: true, index: true },
        type: { type: String, enum: ["DELIVERY", "RETURN"], required: true },
        mainOrderId: { type: mongoose.Schema.Types.ObjectId, ref: "Order", required: true },
        vendorOrderId: { type: mongoose.Schema.Types.ObjectId, ref: "VendorOrder", required: true },
        orderItemId: { type: mongoose.Schema.Types.ObjectId, default: null }, // for item-level return
        status: { type: String },
        codAmount: { type: Number, default: 0 }, // COD for this package
    },
    { timestamps: true }
);

ncmOrderSchema.index({ vendorOrderId: 1 });
ncmOrderSchema.index({ orderItemId: 1 });

export const NcmOrder = mongoose.model("NcmOrder", ncmOrderSchema);