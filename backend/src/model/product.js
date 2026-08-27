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

// Extract variantSchema separately (not model)
const variantSchema = new mongoose.Schema({
    name: { type: String, required: true, trim: true },
    quantity: { type: Number, required: true, min: 0, default: 0 },
    price: { type: Number, required: true, min: 0, default: 0 },
    uom: { type: mongoose.Schema.Types.ObjectId, ref: 'Uom', required: true },
    comparePrice: { type: Number, min: 0 },
    medias: [mediaSchema],
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', index: true },
    variantType: { type: String, enum: ['color', 'size', 'material', 'quantity', 'weight', 'custom'] },
    variantTypeValue: { type: String },
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
    isDefaultVariant: { type: Boolean, default: false },
    dimensions: {
        length: { type: Number, min: 0 },
        width: { type: Number, min: 0 },
        height: { type: Number, min: 0 }
    },
    weight: { type: Number, min: 0 }
});

const productSchema = new mongoose.Schema({
    name: { type: String, required: [true, 'Name is required'], trim: true },
    slug: { type: String, required: [true, 'Slug is required'], unique: true, trim: true, index: true },
    description: String,
    shortDescription: { type: String, trim: true },
    sku: { type: String, trim: true, unique: true, sparse: true },
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
    quantity: { type: Number, required: true, default: 0, min: 0 },
    price: { type: Number, required: true, min: 0 },
    comparePrice: { type: Number, min: 0 },
    category: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true, index: true }],
    subCategory: [{ type: mongoose.Schema.Types.ObjectId, ref: 'SubCategory', required: true, index: true }],
    brand: { type: mongoose.Schema.Types.ObjectId, ref: 'Brand' },
    isSecondHand: { type: Boolean, default: false },
    vendor: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor', index: true },
    variants: [variantSchema], // array of variants
    defaultVariant: variantSchema, // single variant subdocument
    uom: { type: mongoose.Schema.Types.ObjectId, ref: 'Uom' },
    medias: [mediaSchema],
    thumbnailImage: {
        url: { type: String, trim: true, match: /^https?:\/\/[^\s/$.?#].[^\s]*$/ },
        publicId: String,
        altText: String,
        resourceType: { type: String, enum: ['image'], default: 'image' }
    },
    isFeatured: { type: Boolean, default: false },
    tags: [{ type: String, trim: true }],
    rating: {
        averageRating: { type: Number, default: 0, min: 0, max: 5 },
        totalRating: { type: Number, default: 0 }
    },
    location: { type: String, trim: true },
    returnPolicy: { type: String, enum: ['no return', 'returnable', 'exchangeable'], default: 'no return' },
    returnWindowDays: { type: Number, min: 0, default: 0 },
    warrantyText: { type: String, trim: true, maxlength: 120, default: '' },
    cashOnDeliveryAvailable: { type: Boolean, default: false },
    dimensions: {
        length: { type: Number, min: 0 },
        width: { type: Number, min: 0 },
        height: { type: Number, min: 0 }
    },
    weight: { type: Number, min: 0 },

    // Soft delete fields
    markedForDeletion: { type: Boolean, default: false, index: true },
    deletionDate: { type: Date }
}, { timestamps: true });

// Apply soft delete plugin
productSchema.plugin(softDeleteFilter);

// Pre-save hook for validation logic
productSchema.pre('save', function (next) {
    const hasVariants = this.variants && this.variants.length > 0;
    const hasCustomization = this.isCustomizable;

    if (hasVariants && hasCustomization) {
        return next(new Error('A product cannot have both variants and customization.'));
    }

    if (hasVariants && this.customizationDescription) {
        return next(new Error('Customization description should not be provided for products with variants.'));
    }

    if (hasVariants && !this.defaultVariant) {
        return next(new Error('Default variant is required for products with variants.'));
    }

    if (hasCustomization && (!this.customizationDescription || this.customizationDescription.trim() === '')) {
        return next(new Error('Customization description is required if the product is customizable.'));
    }

    next();
});
export const Product = mongoose.models.Product || mongoose.model('Product', productSchema);


