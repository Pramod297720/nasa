
import mongoose from 'mongoose';
import { Product } from '../model/product.js';
import { HTTP404Error, HTTP422Error } from '../errors/httpErrors.js';
import { createProductSchema, updateProductSchema } from '../validators/productSchema.js';
import { copyFileInCloudinary, deleteFileFromCloudinary } from './cloudinary.js';
import { SubCategory } from '../model/subcategory.js';
// services/productService.js
import {
    validateAndParse,
    checkSkuUniqueness,
    validateReferences,
    prepareVariants,
    sanitizeProductData,
    buildProductData,
    cleanupRemovedProductMedias
} from '../helpers/productHelpers.js';
import { Uom } from '../model/uom.js';
import { PRODUCT_CONDITION } from '../utils/constants.js';

export const fetchProductAndVariant = async (item) => {
    const productId = item?.product?._id;
    const variantId = item?.variant?._id;

    if (!productId) throw new HTTP422Error("Product ID is missing");

    const product = await Product.findById(productId);

    if (!product) throw new HTTP422Error("Product not found");
    if (product.status === "inactive") throw new HTTP422Error("Product is inactive");

    let variant = null;

    if (product.variants.length > 0) {
        if (!variantId) {
            throw new HTTP422Error(
                "Product has variants but no variant selected",
                [],
                "MISSING_VARIANT"
            );
        }

        variant = product.variants.find(v => v._id.toString() === variantId.toString());
        if (!variant) throw new HTTP422Error("Selected variant not found");
        if (variant.status === "inactive") throw new HTTP422Error("Variant is inactive");
    }

    return { product, variant };
};
// Helper to generate a unique slug
export const generateUniqueSlug = async (name, Model) => {
    const baseSlug = name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    let slug = baseSlug;
    let suffix = 1;
    while (true) {
        const existing = await Model.findOne({ slug });
        if (!existing) return slug;
        slug = `${baseSlug}-${suffix++}`;
    }
};

// Helper to process medias (move from temp to products folder in Cloudinary)
export const processMedias = async (medias = [], movedMedias = []) => {
    const processed = [];
    for (const media of medias) {
        if (media.url && media.publicId && media.publicId.startsWith('temp/')) {
            const moved = await copyFileInCloudinary({
                fileUrl: media.url,
                publicId: media.publicId,
                resourceType: media.resourceType || 'image',
                targetFolderPath: 'products',
            });
            const processedMedia = {
                url: moved.fileUrl,
                publicId: moved.publicId,
                altText: media.altText || '',
                resourceType: media.resourceType || 'image',
                isThumbnail: media.isThumbnail || false,
                thumbnail: media.thumbnail || undefined,
            };
            processed.push(processedMedia);
            movedMedias.push(processedMedia);
        } else {
            processed.push(media);
        }
    }
    return processed;
};

// Helper to process a thumbnail image
export const processThumbnail = async (thumbnail, movedMedias = []) => {
    if (!thumbnail?.publicId) return thumbnail;
    if (thumbnail.publicId.startsWith('temp/')) {
        const moved = await copyFileInCloudinary({
            fileUrl: thumbnail.url,
            publicId: thumbnail.publicId,
            resourceType: thumbnail.resourceType || 'image',
            targetFolderPath: 'products',
        });
        const processedThumb = {
            url: moved.fileUrl,
            publicId: moved.publicId,
            altText: thumbnail.altText || '',
            resourceType: thumbnail.resourceType || 'image',
        };
        movedMedias.push(processedThumb);
        return processedThumb;
    }
    return thumbnail;
};

// Helper to delete all moved medias from Cloudinary
export const cleanupMovedMedias = async (movedMedias) => {
    for (const media of movedMedias) {
        // 1. Delete from destination
        if (media.publicId) {
            try {
                await deleteFileFromCloudinary(media.publicId, media.resourceType || 'image');
                console.log(`Deleted media ${media.publicId}`);
            } catch (err) {
                console.error(`Failed to delete media ${media.publicId}:`, err);
            }
        }

        // 2. Restore original from backup (optional)
        if (media.originalPublicId && media.publicId) {
            try {
                // Restore by copying original back to temp
                await cloudinary.api.resource(media.originalPublicId); // confirm it exists
                await cloudinary.v2.uploader.rename(
                    media.originalPublicId,
                    media.publicId, // restore to original
                    { overwrite: true }
                );
                console.log(`Restored ${media.originalPublicId} back from ${media.publicId}`);
            } catch (err) {
                console.warn(`Failed to restore ${media.originalPublicId}:`, err.message);
            }
        }

        // 3. Do same for thumbnail
        if (media.thumbnail?.publicId) {
            try {
                await deleteFileFromCloudinary(media.thumbnail.publicId, media.thumbnail.resourceType || 'image');
            } catch (err) {
                console.error(`Failed to delete thumbnail ${media.thumbnail.publicId}:`, err);
            }

            if (media.thumbnail.originalPublicId) {
                try {
                    await cloudinary.v2.uploader.rename(
                        media.thumbnail.originalPublicId,
                        media.thumbnail.publicId,
                        { overwrite: true }
                    );
                } catch (err) {
                    console.warn(`Failed to restore thumbnail ${media.thumbnail.originalPublicId}:`, err.message);
                }
            }
        }
    }
};


// const { generateUniqueSlug } = require('../helpers/slugHelper');
// const { processMedias, processThumbnail } = require('../helpers/mediaHelper');
// const { createProductSchema } = require('../validators/productSchemas');

export const createProductService = async (reqBody) => {
    // 1. Validate input
    const data = validateAndParse(createProductSchema, reqBody);

    // 2. Ensure unique slug
    const slug = await generateUniqueSlug(data.name, Product);
    if (!slug) throw new HTTP422Error('Failed to generate unique slug.');

    // 3. Ensure SKU uniqueness
    await checkSkuUniqueness(data.sku);

    // 4. Validate reference object IDs and statuses
    await validateReferences(data);

    const session = await mongoose.startSession();
    session.startTransaction();
    const movedMedias = [];

    try {
        // 5. Process top-level media fields
        const medias = await processMedias(data.medias || [], movedMedias);
        const thumbnailImage = await processThumbnail(data.thumbnailImage, movedMedias);

        // 6. Process variants and defaultVariant
        const { variants, defaultVariant, totalQuantity } = await prepareVariants(data.variants, movedMedias);

        // 7. Build and sanitize product data
        let productData = buildProductData({
            data,
            slug,
            medias,
            thumbnailImage,
            variants,
            defaultVariant,
            totalQuantity,
        });

        productData = sanitizeProductData(productData);


        const product = new Product(productData);
        await product.save({ session });

        await session.commitTransaction();
        return product;

    } catch (error) {
        await session.abortTransaction();
        await cleanupMovedMedias(movedMedias);
        console.error('Error during product creation:', error);
        throw error;
    } finally {
        session.endSession();
    }
};

export const updateProductService = async (reqId, reqBody) => {
    const data = validateAndParse(updateProductSchema, reqBody);
    const productId = reqId;

    const existingProduct = await Product.findById(productId);
    if (!existingProduct) throw new HTTP422Error('Product not found');

    let slug = existingProduct.slug;
    if (data.name && data.name !== existingProduct.name) {
        slug = await generateUniqueSlug(data.name, Product);
    }

    if (data.sku && data.sku !== existingProduct.sku) {
        await checkSkuUniqueness(data.sku);
    }

    await validateReferences(data);

    const session = await mongoose.startSession();
    session.startTransaction();
    const movedMedias = [];

    try {
        const medias = await processMedias(data.medias || [], movedMedias);
        const thumbnailImage = await processThumbnail(data.thumbnailImage, movedMedias);
        console.log("Variant from frontend", data.variants);
        const { variants, defaultVariant, totalQuantity } = await prepareVariants(data.variants, movedMedias);
        console.log("Variants from backend", variants);
        let updatedProductData = buildProductData({
            data,
            slug,
            medias,
            thumbnailImage,
            variants,
            defaultVariant,
            totalQuantity
        });

        updatedProductData = sanitizeProductData(updatedProductData);

        // If variants field is undefined in the request, unset variants and defaultVariant in DB
        let updateQuery;
        if (typeof data.variants === 'undefined') {
            updateQuery = {
                $set: updatedProductData,
                $unset: { variants: "", defaultVariant: "" }
            };
        } else {
            updateQuery = { $set: updatedProductData };
        }

        const updatedProduct = await Product.findByIdAndUpdate(
            productId,
            updateQuery,
            { new: true, session }
        );

        await session.commitTransaction();
        await cleanupRemovedProductMedias(existingProduct, medias, thumbnailImage, variants);
        return updatedProduct;

    } catch (error) {
        await session.abortTransaction();
        await cleanupMovedMedias(movedMedias);
        throw error; // Let global error handler handle it
    } finally {
        session.endSession();
    }
};







const parseIds = (value) =>
    typeof value === 'string'
        ? value.split(',').map((id) => new mongoose.Types.ObjectId(id.trim()))
        : Array.isArray(value)
            ? value.map((id) =>
                typeof id === 'string' ? new mongoose.Types.ObjectId(id.trim()) : id
            )
            : [];

export const getAllProductsService = async ({
    page = 1,
    size = 10,
    searchTerm,
    sortField = 'createdAt',
    sortOrder = 'desc',
    subCategoryId,
    categoryId,
    brandId,
    vendorId,
    minPrice,
    maxPrice,
    minRating,
    status = 'active',
    condition,
    isFeatured,
    deleted = "false"
}) => {
    const filter = {};

    // Text search
    if (searchTerm) {
        filter.name = { $regex: searchTerm, $options: 'i' };
    }

    if (brandId) filter.brand = { $in: parseIds(brandId) };
    if (vendorId) filter.vendor = { $in: parseIds(vendorId) };

    // Handle category filtering - products can now have multiple categories
    if (categoryId) {
        const categories = parseIds(categoryId);
        filter.category = { $in: categories };
    }

    // Handle subcategory filtering - products can now have multiple subcategories
    if (subCategoryId) {
        const subCategories = parseIds(subCategoryId);
        filter.subCategory = { $in: subCategories };
    }

    // If categoryId is provided but no subCategoryId, also include products 
    // that are in subcategories belonging to those categories
    if (categoryId && !subCategoryId) {
        const categories = parseIds(categoryId);
        const subCats = await SubCategory.find({
            category: { $in: categories },
        }).select('_id');

        if (subCats.length > 0) {
            const subCategoryIds = subCats.map((sc) => sc._id);
            // Update filter to include products that have these categories OR subcategories
            filter.$or = [
                { category: { $in: categories } },
                { subCategory: { $in: subCategoryIds } }
            ];
            // Remove the direct category filter since we're using $or
            delete filter.category;
        }
    }

    // Handle deleted filter - for soft-deleted items
    if (deleted === 'true') {
        // Show only deleted items
        filter.markedForDeletion = true;
        // Allow status filter to work independently
        if (status && status !== 'all') {
            filter.status = status;
        }
    } else {
        // Normal queries - exclude deleted items
        // Apply status filter normally
        if (status && status !== 'all') {
            filter.status = status;
        }
    }

    // Price filter
    if (minPrice || maxPrice) {
        filter['price'] = {};
        if (minPrice) filter['price'].$gte = parseFloat(minPrice);
        if (maxPrice) filter['price'].$lte = parseFloat(maxPrice);
        // Clean up if object is empty
        if (Object.keys(filter['price']).length === 0) {
            delete filter['price'];
        }
    }

    if (minRating) {
        filter['rating.averageRating'] = { $gte: parseFloat(minRating) };
    }

    if (condition && condition !== PRODUCT_CONDITION.ALL) {
        if (condition === PRODUCT_CONDITION.SECOND_HAND) {
            filter.isSecondHand = true;
        } else {
            filter.isSecondHand = false;
        }
    }

    // Handle isFeatured filtering
    if (isFeatured !== undefined) {
        if (isFeatured === 'true' || isFeatured === true) {
            filter.isFeatured = true;
        } else if (isFeatured === 'false' || isFeatured === false) {
            filter.isFeatured = false;
        }
        // If isFeatured is not provided or has other values, don't filter by it (show all)
    }

    // Sort remapping
    const sortFieldMap = {
        subCategoryId: 'subCategory',
        categoryId: 'subCategory.category',
        brandId: 'brand',
        vendorId: 'vendor',
        price: 'price',
        createdAt: 'createdAt',
        name: 'name'
    };

    const actualSortField = sortFieldMap[sortField] || sortField;
    const sort = { [actualSortField]: sortOrder === 'asc' ? 1 : -1 };
    const skip = (page - 1) * size;
    const limit = parseInt(size, 10);

    // Aggregation Pipeline
    const pipeline = [];

    // Handle soft delete filtering for aggregation
    if (deleted === 'true') {
        // For deleted=true, we want to include soft-deleted items
        // Add includeDeleted flag so the soft-delete plugin doesn't filter them out
        pipeline.push({ $match: { ...filter, includeDeleted: true } });
    } else {
        // For normal queries, exclude soft-deleted items (plugin will handle this)
        pipeline.push({ $match: filter });
    }

    pipeline.push(
        { $sort: sort },
        { $skip: skip },
        { $limit: limit },

        // Manual population
        // Lookup categories (array)
        {
            $lookup: {
                from: 'categories',
                localField: 'category',
                foreignField: '_id',
                as: 'category',
            },
        },
        // Lookup subcategories (array)
        {
            $lookup: {
                from: 'subcategories',
                localField: 'subCategory',
                foreignField: '_id',
                as: 'subCategory',
            },
        },
        // Lookup brand
        {
            $lookup: {
                from: 'brands',
                localField: 'brand',
                foreignField: '_id',
                as: 'brand',
            },
        },
        { $unwind: { path: '$brand', preserveNullAndEmptyArrays: true } },
        // Lookup vendor
        {
            $lookup: {
                from: 'vendors',
                localField: 'vendor',
                foreignField: '_id',
                as: 'vendor',
            },
        },
        { $unwind: { path: '$vendor', preserveNullAndEmptyArrays: true } },
        // Lookup UOM
        {
            $lookup: {
                from: 'uoms',
                localField: 'uom',
                foreignField: '_id',
                as: 'uom',
            },
        },
        { $unwind: { path: '$uom', preserveNullAndEmptyArrays: true } }
    );

    const products = await Product.aggregate(pipeline);

    // Count pipeline - apply same soft delete logic
    const totalPipeline = [];

    if (deleted === 'true') {
        // For deleted=true, count soft-deleted items
        // Add includeDeleted flag so the soft-delete plugin doesn't filter them out
        totalPipeline.push({ $match: { ...filter, includeDeleted: true } });
    } else {
        // For normal queries, exclude soft-deleted items from count (plugin will handle this)
        totalPipeline.push({ $match: filter });
    }

    totalPipeline.push({ $count: 'total' });

    const totalRecordsForCurrentFilter = await Product.countDocuments(filter);

    // Build base filter for total counts - if vendorId is passed, apply it to all counts
    const baseCountFilter = {
        status: { $in: ["active", "inactive"] },
        markedForDeletion: false
    };

    if (vendorId) {
        baseCountFilter.vendor = { $in: parseIds(vendorId) };
    }

    const totalRecords = await Product.countDocuments(baseCountFilter);
    const activeRecords = await Product.countDocuments({
        ...baseCountFilter,
        status: 'active'
    });
    const inactiveRecords = await Product.countDocuments({
        ...baseCountFilter,
        status: 'inactive'
    });

    return { products, totalRecords, activeRecords, inactiveRecords, totalRecordsForCurrentFilter };
};

export const getProductByIdService = async (id) => {
    const product = await Product.findOne({
        _id: id,
        includeDeleted: true
    })
        .populate({
            path: 'category',
            select: '_id name slug status'
        })
        .populate({
            path: 'subCategory',
            select: '_id name slug status category',
            populate: {
                path: 'category',
                select: '_id name slug status'
            }
        })
        .populate('brand', '_id name')
        .populate('vendor', '_id vendorName')
        .populate('uom') // Main product-level UOM
        .populate('variants.uom', '_id name') // Populate uom in variants array
        .populate('defaultVariant.uom', '_id name') // Populate uom in defaultVariant
        .lean();

    if (!product) throw new HTTP404Error("Product not found.");
    return product;
};

export const getProductBySlugService = async (slug) => {
    const product = await Product.findOne({
        slug,
        includeDeleted: true
    })
        .populate({
            path: 'category',
            select: '_id name slug status'
        })
        .populate({
            path: 'subCategory',
            select: '_id name slug status category',
            populate: {
                path: 'category',
                select: '_id name slug status'
            }
        })
        .populate('brand', '_id name')
        .populate('vendor', '_id vendorName')
        .populate('uom') // Main product-level UOM
        .populate('variants.uom', '_id name') // Populate uom in variants array
        .populate('defaultVariant.uom', '_id name') // Populate uom in defaultVariant
        .lean();

    if (!product) throw new HTTP404Error("Product not found.");
    return product;
};

export const deleteProductService = async (id) => {
    if (!mongoose.Types.ObjectId.isValid(id)) {
        throw new HTTP422Error('Invalid product ID.');
    }
    const oid = new mongoose.Types.ObjectId(id);

    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        // Find product even if already marked for deletion (idempotent)
        const product = await Product.findOne({
            _id: oid,
            includeDeleted: true
        }).session(session);

        if (!product) {
            throw new HTTP404Error('Product not found.');
        }

        // Mark for deletion
        product.status = 'inactive';
        product.markedForDeletion = true;
        product.deletionDate = new Date();

        // Mark all variants as inactive
        if (product.variants && product.variants.length > 0) {
            product.variants.forEach(variant => {
                variant.status = 'inactive';
            });
        }

        // Disable validation during save since we're only updating deletion flags
        await product.save({ session, validateBeforeSave: false });

        await session.commitTransaction();
        return product;
    } catch (error) {
        if (session.inTransaction()) {
            await session.abortTransaction();
        }
        throw new Error(`Product deletion failed: ${error.message}`);
    } finally {
        session.endSession();
    }
};

export const restoreProductService = async (id) => {
    if (!mongoose.Types.ObjectId.isValid(id)) {
        throw new HTTP422Error('Invalid product ID.');
    }

    // Find product even if soft-deleted
    const product = await Product.findOne({ _id: id, includeDeleted: true });
    if (!product) {
        throw new HTTP404Error('Product not found.');
    }

    if (!product.markedForDeletion) {
        throw new HTTP422Error('Product is not marked for deletion.');
    }

    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        product.status = 'active';
        product.markedForDeletion = false;
        product.deletionDate = null;

        if (product.variants && product.variants.length > 0) {
            product.variants.forEach(variant => {
                variant.status = 'active';
            });
        }

        // Disable validation during save since we're only updating deletion flags
        await product.save({ session, validateBeforeSave: false });

        await session.commitTransaction();
        return product;
    } catch (error) {
        await session.abortTransaction();
        throw new Error(`Product restoration failed: ${error.message}`);
    } finally {
        session.endSession();
    }
};

