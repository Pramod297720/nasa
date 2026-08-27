// helpers/productHelpers.js
import mongoose from "mongoose";
import { HTTP422Error } from "../errors/httpErrors.js";
import { generateUniqueSlug } from "./slugHelper.js";
import { processMedias, processThumbnail, cleanupMovedMedias } from './mediaHelper.js';
import { Product } from '../model/product.js';

/**
 * Validate and parse incoming payload using Zod schema (unchanged).
 */
export function validateAndParse(schema, data) {
    const parsed = schema.safeParse(data);
    if (!parsed.success) {
        parsed.error.errors.forEach(e => {
            const path = e.path.length ? e.path.join('.') : '(root)';
            console.error(`Error at ${path}: ${e.message} (received value type: ${typeof e.input})`);
        });

        const message = parsed.error.errors.map(e => {
            const path = e.path.length ? e.path.join('.') : '(root)';
            return `${path} - ${e.message}`;
        }).join(', ');

        throw new HTTP422Error(message);
    }
    return parsed.data;
}

/**
 * Check SKU uniqueness (skip for second-hand products).
 * @param {string} sku
 * @param {boolean} isSecondHand
 */
export async function checkSkuUniqueness(sku, isSecondHand = false) {
    if (isSecondHand) return; // skip SKUs for second-hand
    if (!sku) return;
    const existing = await Product.findOne({ sku: sku.trim() });
    if (existing) throw new HTTP422Error('Product with this SKU already exists.');
}

/**
 * Validate reference ids (categories, subcategories, vendor, uom, brand).
 * Accepts options: { isSecondHand }
 */
export async function validateReferences(data, options = {}) {
    const { isSecondHand = false } = options;

    const checks = [
        { key: 'categoryIds', model: 'Category', name: 'Category', isArray: true },
        { key: 'subCategoryIds', model: 'SubCategory', name: 'SubCategory', isArray: true },
        // vendorId is optional for second-hand; required for vendor products (Zod should primarily enforce)
        { key: 'vendorId', model: 'Vendor', name: 'Vendor', isArray: false },
        { key: 'uomId', model: 'Uom', name: 'UOM', isArray: false },
        { key: 'brandId', model: 'Brand', name: 'Brand', isArray: false },
    ];

    // If second-hand product, require userId instead of vendorId
    if (isSecondHand) {
        // userId must exist and be a valid active user (assume model 'User' exists)
        const userId = data.userId || data.user; // support both keys
        if (!userId) throw new HTTP422Error('userId is required for second-hand products.');
        if (!mongoose.Types.ObjectId.isValid(userId)) throw new HTTP422Error('Invalid userId provided.');
        const userExists = await mongoose.model('User').findOne({ _id: userId, status: 'active' });
        if (!userExists) throw new HTTP422Error('User does not exist or is inactive.');
    }

    for (const check of checks) {
        const value = data[check.key];

        // Skip vendor checks for second-hand products
        if (isSecondHand && check.key === 'vendorId') continue;

        if (value) {
            if (check.isArray) {
                if (!Array.isArray(value) || value.length === 0) {
                    throw new HTTP422Error(`${check.name} must be a non-empty array.`);
                }
                for (const id of value) {
                    if (!mongoose.Types.ObjectId.isValid(id)) {
                        throw new HTTP422Error(`Invalid ${check.name} ID provided: ${id}`);
                    }
                }
                const existingRecords = await mongoose.model(check.model).find({
                    _id: { $in: value },
                    status: 'active'
                });

                if (existingRecords.length !== value.length) {
                    const existingIds = existingRecords.map(record => record._id.toString());
                    const missingIds = value.filter(id => !existingIds.includes(id.toString()));
                    throw new HTTP422Error(`Some ${check.name} records do not exist or are inactive: ${missingIds.join(', ')}`);
                }
            } else {
                if (!mongoose.Types.ObjectId.isValid(value)) {
                    throw new HTTP422Error(`Invalid ${check.name} ID provided.`);
                }
                const exists = await mongoose.model(check.model).findOne({ _id: value, status: 'active' });
                if (!exists) {
                    console.log("ID:", value);
                    console.log("model:", check.model);
                    throw new HTTP422Error(`${check.name} does not exist or is inactive.`);
                }
            }
        }
    }
}

/**
 * Prepare variants - skip for second-hand products
 * @param {Array} variants
 * @param {Array} movedMedias
 * @param {Array} existingVariants
 * @param {boolean} isSecondHand
 */
export async function prepareVariants(variants = [], movedMedias = [], existingVariants = [], isSecondHand = false) {
    if (isSecondHand) {
        // second-hand items must not have variants
        return { variants: [], defaultVariant: null, totalQuantity: 0 };
    }

    if (!Array.isArray(variants) || variants.length === 0) {
        return { variants: [], defaultVariant: null, totalQuantity: 0 };
    }

    // SKU validation removed for variants
    let totalQuantity = 0;

    const processedVariants = await Promise.all(variants.map(async (variant) => {
        const vMedias = await processMedias(variant.medias || [], movedMedias);
        const vThumbnail = await processThumbnail(variant.thumbnail, movedMedias);
        totalQuantity += variant.quantity || 0;

        // Remove sku field if present (for backward compatibility)
        const { sku, ...variantWithoutSku } = variant;

        return {
            ...variantWithoutSku,
            medias: vMedias.length > 0 ? vMedias : undefined,
            thumbnail: vThumbnail?.url ? vThumbnail : undefined,
            uom: variant.uomId || variant.uom,
        };
    }));

    const defaultVariant = processedVariants.find(v => v.isDefaultVariant) || processedVariants[0];

    return { variants: processedVariants, defaultVariant, totalQuantity };
}

/**
 * Sanitize product data before saving: remove empty medias/thumbnail,
 * and if isSecondHand remove vendor/sku/variants/defaultVariant
 */
export function sanitizeProductData(productData, options = {}) {
    const { isSecondHand = false } = options;
    const cleaned = { ...productData };

    if (!cleaned.medias || cleaned.medias.length === 0) delete cleaned.medias;
    if (!cleaned.thumbnailImage || !cleaned.thumbnailImage.url) delete cleaned.thumbnailImage;

    if (cleaned.variants) {
        cleaned.variants = cleaned.variants.map(v => {
            if (!v.medias || v.medias.length === 0) delete v.medias;
            if (!v.thumbnail || !v.thumbnail.url) delete v.thumbnail;
            return v;
        });
    }

    if (cleaned.defaultVariant) {
        if (!cleaned.defaultVariant.medias || cleaned.defaultVariant.medias.length === 0) delete cleaned.defaultVariant.medias;
        if (!cleaned.defaultVariant.thumbnail || !cleaned.defaultVariant.thumbnail.url) delete cleaned.defaultVariant.thumbnail;
    }

    // Remove vendor-only fields for second-hand
    if (isSecondHand) {
        delete cleaned.vendor;
        delete cleaned.vendorId;
        delete cleaned.sku;
        delete cleaned.variants;
        delete cleaned.defaultVariant;
    }

    return cleaned;
}

/**
 * Build product data object to be saved into DB.
 * Accepts isSecondHand to map user/vendor correctly and avoid vendor-only fields.
 */
export function buildProductData({ data, slug, medias, thumbnailImage, variants, defaultVariant, totalQuantity, isSecondHand = false }) {
    const product = {
        ...data,
        slug,
        // accept either categoryIds (create schema) or category (some callers)
        category: data.categoryIds || data.category,
        subCategory: data.subCategoryIds || data.subCategory,
    };

    // For second-hand, map user -> user (model expects `user`) and ensure isSecondHand true
    if (isSecondHand) {
        // accept userId or user
        if (data.userId) product.user = data.userId;
        else if (data.user) product.user = data.user;
        product.isSecondHand = true;
    } else {
        if (data.vendorId) product.vendor = data.vendorId;
        if (data.sku) product.sku = data.sku;
    }

    // accept either brandId or brand, uomId or uom
    if (data.brandId) product.brand = data.brandId;
    else if (data.brand) product.brand = data.brand;
    if (data.uomId) product.uom = data.uomId;
    else if (data.uom) product.uom = data.uom;
    if (medias && medias.length > 0) product.medias = medias;
    if (thumbnailImage?.url) product.thumbnailImage = thumbnailImage;

    if (!isSecondHand) {
        if (variants && variants.length > 0) product.variants = variants;
        if (defaultVariant) product.defaultVariant = defaultVariant;
        if (defaultVariant?.medias && defaultVariant.medias.length > 0) {
            product.thumbnailImage = product.thumbnailImage || defaultVariant.medias[0];
        }
        if (totalQuantity > 0) product.quantity = totalQuantity;
        if (defaultVariant) product.price = defaultVariant.price ?? product.price;
    } else {
        // second-hand: ensure quantity and price
        product.quantity = totalQuantity > 0 ? totalQuantity : (data.quantity ?? 1);
        product.price = data.price ?? product.price;
    }

    // Remove input-only names
    delete product.categoryIds;
    delete product.subCategoryIds;
    delete product.vendorId;
    delete product.brandId;
    delete product.uomId;
    delete product.userId;

    return product;
}

/**
 * Detect removed media publicIds (helper used by cleanupRemovedProductMedias)
 */
export const detectRemovedMediaPublicIds = (oldMedias = [], newMedias = []) => {
    const newPublicIds = (newMedias || []).map(m => m && m.publicId).filter(Boolean);
    return (oldMedias || [])
        .map(m => m && m.publicId)
        .filter(pid => pid && !newPublicIds.includes(pid));
};

/**
 * Cleanup removed medias for product and variants.
 * Compatible with second-hand products that have no variants.
 */
export async function cleanupRemovedProductMedias(existingProduct, newMedias, newThumbnail, newVariants) {
    // 1. Cleanup removed product medias
    const removedProductMediaIds = detectRemovedMediaPublicIds(existingProduct.medias || [], newMedias || []);
    if (removedProductMediaIds.length > 0) {
        await cleanupMovedMedias(removedProductMediaIds.map(publicId => ({ publicId })));
    }

    // 2. Cleanup removed product thumbnail if changed or removed
    if (
        existingProduct.thumbnailImage?.publicId &&
        (!newThumbnail || existingProduct.thumbnailImage.publicId !== newThumbnail.publicId)
    ) {
        await cleanupMovedMedias([{ publicId: existingProduct.thumbnailImage.publicId }]);
    }


    // 3. Cleanup for variants only if variants exist on existing product
    for (const oldVariant of existingProduct.variants || []) {
        // Find corresponding updated variant (check both _id and id fields)
        const updatedVariant = (newVariants || []).find(v => {
            const variantId = v._id || v.id;
            if (!variantId || !oldVariant._id) return false;

            // Convert both to strings safely (handles ObjectId and string types)
            const newId = variantId.toString ? variantId.toString() : String(variantId);
            const oldId = oldVariant._id.toString ? oldVariant._id.toString() : String(oldVariant._id);

            return newId === oldId;
        });

        if (!updatedVariant) {
            // Variant removed entirely: delete all its medias and thumbnail
            console.log(`🗑️ Variant removed: ${oldVariant.name} (ID: ${oldVariant._id})`);
            if (oldVariant.medias) {
                await cleanupMovedMedias(oldVariant.medias.map(m => ({ publicId: m.publicId })));
            }
            if (oldVariant.thumbnail?.publicId) {
                await cleanupMovedMedias([{ publicId: oldVariant.thumbnail.publicId }]);
            }
            continue;
        }

        // Variant exists, check for removed medias
        const removedVariantMediaIds = detectRemovedMediaPublicIds(oldVariant.medias || [], updatedVariant.medias || []);
        if (removedVariantMediaIds.length > 0) {
            await cleanupMovedMedias(removedVariantMediaIds.map(publicId => ({ publicId })));
        }

        // Check if variant thumbnail was removed or changed
        if (
            oldVariant.thumbnail?.publicId &&
            (!updatedVariant.thumbnail || oldVariant.thumbnail.publicId !== updatedVariant.thumbnail.publicId)
        ) {
            await cleanupMovedMedias([{ publicId: oldVariant.thumbnail.publicId }]);
        }
    }
}


