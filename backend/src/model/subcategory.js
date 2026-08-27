import mongoose from "mongoose";
import softDeleteFilter from "../plugins/softDeleteFilter.js"

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

const subCategorySchema = new mongoose.Schema(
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
        category: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Category',
            required: [true, 'Category ID is required'],
            validate: {
                validator: (v) => objectIdRegex.test(String(v)),
                message: 'Invalid Category ID',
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
        collection: 'subcategories',
    }
);



subCategorySchema.index({ name: 1 });
subCategorySchema.index({ status: 1 });
subCategorySchema.index({ category: 1 });

subCategorySchema.plugin(softDeleteFilter);

export const SubCategory =
    mongoose.models.SubCategory ||
    mongoose.model('SubCategory', subCategorySchema);
