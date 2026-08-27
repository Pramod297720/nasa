// models/Category.js
import mongoose from "mongoose";
import softDeleteFilter from "../plugins/softDeleteFilter.js"

const categorySchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, 'Name is required'],
            trim: true,
        },
        subcategories: [{
            type: mongoose.Schema.Types.ObjectId,
            ref: 'SubCategory'
        }],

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
        backgroundColor: {
            type: String,
            required: false,
        },
        order: {
            type: Number,
            required: false,
            min: 1,
            max: 5
        },
        listingOrder: {
            type: Number,
            required: false,
            validate: {
                validator: function (v) {
                    return v === null || Number.isInteger(v);
                },
                message: '{VALUE} must be an integer'
            },
            min: 1
        },

        // Soft delete fields
        markedForDeletion: { type: Boolean, default: false, index: true },
        deletionDate: { type: Date }
    },
    {
        timestamps: true,
        versionKey: false,
        collection: 'categories',
        strictPopulate: false, // Allow populating fields not in schema
    }
);



categorySchema.index({ name: 1 });
categorySchema.index({ status: 1 });

// Apply soft delete plugin
categorySchema.plugin(softDeleteFilter);

export const Category = mongoose.model('Category', categorySchema);