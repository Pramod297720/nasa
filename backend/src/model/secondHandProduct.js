import mongoose from "mongoose";
import softDeleteFilter from "../plugins/softDeleteFilter.js"

// Standalone schema and model for second-hand products (separate collection)
const secondHandProductSchema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },

    // Second-hand specific fields
    condition: { type: String, enum: ['like new', 'good', 'fair', 'poor'], required: true },
    usedDuration: { type: String, trim: true }, // e.g. "6 months"
    purchaseDate: { type: Date },
    reasonForSelling: { type: String, trim: true },

    // Common product fields used by second-hand items
    name: { type: String, required: true, trim: true, index: true },
    slug: { type: String, required: true, trim: true, unique: true, index: true },
    description: { type: mongoose.Schema.Types.Mixed, required: false },
    shortDescription: { type: String, trim: true },
    price: { type: Number, required: true, min: 0 },
    comparePrice: { type: Number, min: 0 },
    category: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Category', index: true }],
    subCategory: [{ type: mongoose.Schema.Types.ObjectId, ref: 'SubCategory', index: true }],
    brand: { type: mongoose.Schema.Types.ObjectId, ref: 'Brand' },
    uom: { type: mongoose.Schema.Types.ObjectId, ref: 'Uom' },
    medias: [{
        url: { type: String, trim: true },
        publicId: { type: String, trim: true },
        altText: { type: String, trim: true },
        resourceType: { type: String, enum: ['image'], default: 'image' },
    }],
    thumbnailImage: {
        url: { type: String, trim: true },
        publicId: { type: String, trim: true },
        altText: { type: String, trim: true },
    },
    quantity: { type: Number, default: 1, min: 0 },
    isFeatured: { type: Boolean, default: false },
    tags: [{ type: String, trim: true }],
    location: { type: String, trim: true },
    status: { type: String, enum: ['active', 'inactive', 'deleted'], default: 'active' },
    dimensions: {
        length: { type: Number, min: 0 },
        width: { type: Number, min: 0 },
        height: { type: Number, min: 0 }
    },
    weight: { type: Number, min: 0 },
    markedForDeletion: { type: Boolean, default: false, index: true },
    deletionDate: { type: Date },
}, {
    collection: 'secondHandProducts',
    timestamps: true,
});

// Apply soft delete plugin
secondHandProductSchema.plugin(softDeleteFilter);

// Register/create a standalone model name to guarantee the collection used is
// `secondHandProducts` even if a discriminator model with name
// 'SecondHandProduct' already exists and points to another collection.
const standaloneName = 'SecondHandProductStandalone';
export const SecondHandProduct = mongoose.models[standaloneName] || mongoose.model(standaloneName, secondHandProductSchema, 'secondHandProducts');

