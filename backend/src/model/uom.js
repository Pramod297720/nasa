import mongoose from "mongoose";
import softDeleteFilter from "../plugins/softDeleteFilter.js"

const uomSchema = new mongoose.Schema(
    {
        code: {
            type: String,
            required: [true, 'Code is required'],
            unique: true,
            trim: true,
            uppercase: true,
        },

        name: {
            type: String,
            required: [true, 'Name is required'],
            trim: true,
        },

        symbol: {
            type: String,
            required: [true, 'Symbol is required'],
            trim: true,
        },

        uomType: {
            type: String,
            enum: ['weight', 'volume', 'count', 'bundle'],
            required: [true, 'UOM type is required'],
        },

        status: {
            type: String,
            enum: ['active', 'inactive'],
            default: 'active',
        },
        markedForDeletion: {
            type: Boolean,
            default: false,
        },
        deletionDate: {
            type: Date,
        },
    },
    {
        timestamps: true,
        versionKey: false,
        collection: 'uoms',
    }
);

uomSchema.index({ code: 1 });
uomSchema.index({ status: 1 });

uomSchema.plugin(softDeleteFilter);

export const Uom =
    mongoose.models.Uom ||
    mongoose.model('Uom', uomSchema);

