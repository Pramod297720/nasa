import mongoose from "mongoose";

const stockAdjustmentSchema = new mongoose.Schema({
    adjustmentType: {
        type: String,
        enum: ['addition', 'deduction'],
        required: true,
    },
    adjustmentReason: {
        type: String,
        required: true,
        trim: true,
    },
    adjustmentDate: {
        type: Date,
        default: Date.now,
    },
    vendor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Vendor',
        required: true,
    },
    note: {
        type: String,
        trim: true,
    },
    items: [
        {
            product: {
                type: mongoose.Schema.Types.ObjectId,
                ref: 'Product',
                required: true,
            },
            variant: {
                type: mongoose.Schema.Types.ObjectId,
                required: false,
            },
            quantity: {
                type: Number,
                required: true,
                min: 1,
            },
        },
    ],
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
    },
}, { timestamps: true });

export const StockAdjustment = mongoose.model('StockAdjustment', stockAdjustmentSchema);
