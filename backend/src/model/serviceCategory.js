import mongoose from "mongoose";
import softDeleteFilter from "../plugins/softDeleteFilter.js"

const serviceCategorySchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, 'Name is required'],
            trim: true,
        },

        image: {
            url: { type: String, trim: true },
            publicId: { type: String, trim: true },
            resourceType: { type: String, enum: ['image'], default: 'image' },
            altText: { type: String, trim: true },
        },

        status: {
            type: String,
            enum: ['active', 'inactive'],
            default: 'inactive',
        },
        // Soft delete fields
        markedForDeletion: { type: Boolean, default: false, index: true },
        deletionDate: { type: Date }
    },
    {
        timestamps: true,
        versionKey: false,
        collection: 'service_categories',
    }
);



serviceCategorySchema.index({ name: 1 });
serviceCategorySchema.index({ status: 1 });

// Apply soft delete plugin
serviceCategorySchema.plugin(softDeleteFilter);

export const ServiceCategory = mongoose.model('ServiceCategory', serviceCategorySchema);