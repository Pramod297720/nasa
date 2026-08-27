import mongoose from "mongoose";
import softDeleteFilter from "../plugins/softDeleteFilter.js"

const mediaSchema = new mongoose.Schema({
    url: {
        type: String,
        required: true,
        trim: true,
        match: /^https?:\/\/[^\s/$.?#].[^\s]*$/
    },
    publicId: { type: String, trim: true },
    altText: { type: String, trim: true },
    resourceType: { type: String, enum: ['image'] },
    thumbnail: {
        url: { type: String, trim: true, match: /^https?:\/\/[^\s/$.?#].[^\s]*$/ },
        publicId: { type: String, trim: true },
        altText: { type: String, trim: true },
        resourceType: { type: String, enum: ['image'], default: 'image' }
    },
    isThumbnail: { type: Boolean, default: false }
}, { _id: false });

const serviceSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Service name is required'],
        trim: true
    },
    slug: {
        type: String,
        required: [true, 'Slug is required'],
        unique: true,
        trim: true,
        index: true
    },
    description: { type: String, trim: true },
    shortDescription: { type: String, trim: true },

    serviceCategory: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'ServiceCategory',
        required: true,
        index: true
    },
    serviceSubCategory: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'ServiceSubCategory',
        index: true,
        required: false
    },

    vendor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Vendor',
        required: true,
        index: true
    },

    price: { type: Number, required: true, min: 0 },
    comparePrice: { type: Number, min: 0 },

    pricingUnit: {
        type: String,
        enum: ['per_hour', 'per_day', 'per_job', 'per_unit'],
        default: 'per_job'
    },

    medias: [mediaSchema],

    thumbnailImage: {
        url: {
            type: String,
            trim: true,
            match: /^https?:\/\/[^\s/$.?#].[^\s]*$/
        },
        publicId: String,
        altText: String,
        resourceType: { type: String, enum: ['image'], default: 'image' }
    },

    status: {
        type: String,
        enum: ['active', 'inactive'],
        default: 'active'
    },

    tags: [{ type: String, trim: true }],

    rating: {
        averageRating: { type: Number, default: 0, min: 0, max: 5 },
        totalRating: { type: Number, default: 0 }
    },

    location: { type: String, trim: true },

    isFeatured: { type: Boolean, default: false },

    // Soft delete fields
    markedForDeletion: { type: Boolean, default: false, index: true },
    deletionDate: { type: Date }

}, { timestamps: true });

// Apply soft delete plugin
serviceSchema.plugin(softDeleteFilter);
export const Service = mongoose.model('Service', serviceSchema);
