import mongoose from "mongoose";
import softDeleteFilter from "../plugins/softDeleteFilter.js"

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

const serviceSubCategorySchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, 'Name is required'],
            trim: true,
        },

        status: {
            type: String,
            enum: ['active', 'inactive'],
            default: 'inactive',
        },

        serviceCategory: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'ServiceCategory',
            required: [true, 'Service Category ID is required'],
            validate: {
                validator: (v) => objectIdRegex.test(String(v)),
                message: 'Invalid Service Category ID',
            },
        },

        image: {
            url: { type: String, trim: true },
            publicId: { type: String, trim: true },
            resourceType: { type: String, enum: ['image'], default: 'image' },
            altText: { type: String, trim: true },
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
        collection: 'service_subcategories',
    }
);


serviceSubCategorySchema.index({ name: 1 });
serviceSubCategorySchema.index({ status: 1 });
serviceSubCategorySchema.index({ serviceCategory: 1 });
serviceSubCategorySchema.index({ markedForDeletion: 1 });

serviceSubCategorySchema.plugin(softDeleteFilter);

export const ServiceSubCategory =
    mongoose.models.ServiceSubCategory ||
    mongoose.model('ServiceSubCategory', serviceSubCategorySchema);

