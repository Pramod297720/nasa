// services/productService.js
import mongoose from 'mongoose';
import { SecondHandProduct } from '../model/secondHandProduct.js';
import { Category } from '../model/category.js';
import { Brand } from '../model/brand.js';
import { Vendor } from '../model/vendor.js';
import { Uom } from '../model/uom.js';
import { SubCategory } from '../model/subcategory.js';
import { HTTP404Error, HTTP422Error } from '../errors/httpErrors.js';
import {
    createProductSchema,
    updateProductSchema,
} from '../validators/productSchema.js';
import {
    createSecondHandProductSchema,
    updateSecondHandProductSchema,
} from '../validators/secondHandProductSchema.js';
import {
    copyFileInCloudinary,
    deleteFileFromCloudinary,
} from './cloudinary.js';

import {
    validateAndParse,
    checkSkuUniqueness,
    validateReferences,
    prepareVariants,
    sanitizeProductData,
    buildProductData,
    cleanupRemovedProductMedias,
} from '../helpers/productHelpers.js';
import { SECOND_HAND_PRODUCT_CONDITION } from '../utils/constants.js';


const generateUniqueSlug = async (name, Model) => {
    const baseSlug = name
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
    let slug = baseSlug;
    let suffix = 1;
    while (true) {
        const existing = await Model.findOne({ slug });
        if (!existing) return slug;
        slug = `${baseSlug}-${suffix++}`;
    }
};

const processMedias = async (medias = [], movedMedias = []) => {
    const processed = [];
    for (const media of medias) {
        if (media && media.url && media.publicId && media.publicId.startsWith('temp/')) {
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

const processThumbnail = async (thumbnail, movedMedias = []) => {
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

const cleanupMovedMedias = async (movedMedias = []) => {
    for (const media of movedMedias) {
        if (media.publicId) {
            try {
                await deleteFileFromCloudinary(media.publicId, media.resourceType || 'image');
            } catch (err) {
                console.error(`Failed to delete media ${media.publicId}:`, err);
            }
        }

        if (media.thumbnail?.publicId) {
            try {
                await deleteFileFromCloudinary(media.thumbnail.publicId, media.thumbnail.resourceType || 'image');
            } catch (err) {
                console.error(`Failed to delete thumbnail ${media.thumbnail.publicId}:`, err);
            }
        }
    }
};

// parse CSV or array to ObjectId array
const parseIds = (value) =>
    typeof value === 'string'
        ? value.split(',').map((id) => new mongoose.Types.ObjectId(id.trim()))
        : Array.isArray(value)
            ? value.map((id) => (typeof id === 'string' ? new mongoose.Types.ObjectId(id.trim()) : id))
            : [];

// -------------------- Service functions --------------------*/
export const createProductService = async (reqBody) => {
    // Decide validator/model by isSecondHand flag (explicit true -> secondhand)
    const isSecondHand = true
    const schema = createSecondHandProductSchema;

    // 1. Validate input
    const data = validateAndParse(schema, reqBody);

    // 2. Generate unique slug
    const slug = await generateUniqueSlug(data.name, SecondHandProduct);
    if (!slug) throw new HTTP422Error('Failed to generate unique slug.');

    // 3. If vendor product, ensure sku uniqueness
    if (!isSecondHand && data.sku) {
        await checkSkuUniqueness(data.sku);
    }

    // 4. Validate references (categories, subcategories, brand, vendor, uom, user)
    // The validateReferences helper should handle conditional checks (e.g., vendor required for non-secondhand, userId required for secondhand)
    await validateReferences(data, { isSecondHand });

    const session = await mongoose.startSession();
    session.startTransaction();
    const movedMedias = [];
    try {
        // 5. Process medias & thumbnail (works for both types)
        const medias = await processMedias(data.medias || [], movedMedias);
        const thumbnailImage = await processThumbnail(data.thumbnailImage, movedMedias);

        // 6. Variants processing only for non-secondhand products
        let variants = [];
        let defaultVariant = null;
        let totalQuantity = data.quantity || 0;
        if (!isSecondHand) {
            const prepared = await prepareVariants(data.variants, movedMedias);
            variants = prepared.variants;
            defaultVariant = prepared.defaultVariant;
            totalQuantity = prepared.totalQuantity;
        } else {
            // For second-hand, default quantity fallback to 1
            totalQuantity = data.quantity ?? 1;
        }

        // 7. Build product payload depending on type
        let productData = buildProductData({
            data,
            slug,
            medias,
            thumbnailImage,
            variants,
            defaultVariant,
            totalQuantity,
            isSecondHand,
        });

        // 8. Sanitize to remove fields not allowed for second-hand items
        productData = sanitizeProductData(productData, { isSecondHand });

        // 9. Use appropriate model to create (second-hand only)
        // Debug: log model and productData to help diagnose missing fields / wrong collection
        try {
            console.debug('SecondHand model:', SecondHandProduct.modelName, 'collection:', SecondHandProduct.collection.name);
            console.debug('Product data keys before save:', Object.keys(productData));
        } catch (e) {
            console.debug('Unable to log model/collection info:', e.message);
        }

        // This service is second-hand only
        const product = new SecondHandProduct(productData);
        console.log(product);

        await product.save({ session });
        await session.commitTransaction();
        return product;
    } catch (error) {
        await session.abortTransaction();
        await cleanupMovedMedias(movedMedias);
        console.error('Error during product creation:', error);
        throw new Error(`Product creation failed: ${error.message}`);
    } finally {
        session.endSession();
    }
};

/**
 * Update product (handles both vendor and second-hand).
 * NOTE: product type is determined by existing product (you cannot convert vendor <-> second-hand here).
 */
export const updateProductService = async (reqId, reqBody) => {
    const productId = reqId;
    if (!mongoose.Types.ObjectId.isValid(productId)) {
        throw new HTTP422Error('Invalid product ID.');
    }

    // Fetch existing second-hand product
    const existingProduct = await SecondHandProduct.findById(productId).lean();
    if (!existingProduct) throw new HTTP404Error('Product not found');

    const isSecondHand = true;

    // This service only updates second-hand products
    const schema = updateSecondHandProductSchema;
    const data = validateAndParse(schema, reqBody);

    // If name changed, generate unique slug
    let slug = existingProduct.slug;
    if (data.name && data.name !== existingProduct.name) {
        slug = await generateUniqueSlug(data.name, SecondHandProduct);
        if (!slug) throw new HTTP422Error('Failed to generate unique slug.');
    }

    // If SKU changed for vendor product, check uniqueness
    if (!isSecondHand && data.sku && data.sku !== existingProduct.sku) {
        await checkSkuUniqueness(data.sku);
    }

    // Validate references (helper should be aware of isSecondHand to skip vendor requirement)
    await validateReferences(data, { isSecondHand });

    const session = await mongoose.startSession();
    session.startTransaction();
    const movedMedias = [];

    try {
        // Process medias & thumbnail
        const medias = await processMedias(data.medias || [], movedMedias);
        const thumbnailImage = await processThumbnail(data.thumbnailImage, movedMedias);

        // Variants only for vendor products
        let variants = [];
        let defaultVariant = null;
        let totalQuantity = data.quantity ?? existingProduct.quantity ?? 0;

        if (!isSecondHand) {
            const prepared = await prepareVariants(data.variants, movedMedias, existingProduct.variants || []);
            variants = prepared.variants;
            defaultVariant = prepared.defaultVariant;
            totalQuantity = prepared.totalQuantity;
        } else {
            // Ensure vendor/variants/sku/defaultVariant fields are not present in update
            // If front-end sends them, sanitize in build/sanitize step below (or reject earlier via zod)
        }

        // Build updated product object
        let updatedProductData = buildProductData({
            data,
            slug,
            medias,
            thumbnailImage,
            variants,
            defaultVariant,
            totalQuantity,
            isSecondHand,
        });

        // Sanitize (remove vendor/sku/variants if second-hand)
        updatedProductData = sanitizeProductData(updatedProductData, { isSecondHand });

        // If request omitted variants for vendor product (explicitly undefined), unset them
        let updateQuery;
        if (!isSecondHand && typeof data.variants === 'undefined') {
            // Keep existing variants unchanged (legacy behavior in your previous code unsets them)
            // Here, prefer to keep. If you prefer the old behavior (unset), uncomment the next lines:
            // updateQuery = { $set: updatedProductData, $unset: { variants: "", defaultVariant: "" } };
            updateQuery = { $set: updatedProductData };
        } else if (isSecondHand) {
            // Ensure vendor-related fields are explicitly removed if present
            updateQuery = {
                $set: updatedProductData,
                $unset: { vendor: "", sku: "", variants: "", defaultVariant: "" },
            };
        } else {
            updateQuery = { $set: updatedProductData };
        }

        const updatedProduct = await SecondHandProduct.findByIdAndUpdate(
            productId,
            updateQuery,
            { new: true, session }
        );

        // Cleanup any removed medias (helper handles diffing)
        await cleanupRemovedProductMedias(existingProduct, medias, thumbnailImage, variants);

        await session.commitTransaction();
        return updatedProduct;
    } catch (error) {
        await session.abortTransaction();
        await cleanupMovedMedias(movedMedias);
        console.error('Error during product update:', error);
        throw new Error(`Product update failed: ${error.message}`);
    } finally {
        session.endSession();
    }
};

/**
 * Get all products with filters/pagination.
 * Uses aggregation on Product collection (includes discriminators).
 */
export const getAllProductsService = async ({
    page = 1,
    size = 10,
    searchTerm,
    sortField = 'createdAt',
    sortOrder = 'desc',
    subCategoryId,
    categoryId,
    brandId,
    userId,
    minPrice,
    maxPrice,
    minRating,
    status = 'active',
    condition,
    isFeatured,
    deleted,
}) => {

    const filter = {};
    // This service is exclusively for second-hand products
    // No need to filter by isSecondHand since we only query secondHandProducts collection

    // Handle deleted parameter for soft delete filtering
    if (deleted === 'true') {
        filter.includeDeleted = true;
        filter.markedForDeletion = true;
    }

    // text search
    if (searchTerm) filter.name = { $regex: searchTerm, $options: 'i' };

    if (brandId) filter.brand = { $in: parseIds(brandId) };
    if (userId) {
        const userObjectIds = parseIds(userId);

        filter.user = { $in: userObjectIds };
    }

    // categories/subcategories
    if (categoryId) {
        const categories = parseIds(categoryId);
        filter.category = { $in: categories };
    }
    if (subCategoryId) {
        const subCategories = parseIds(subCategoryId);
        filter.subCategory = { $in: subCategories };
    }

    // Expand category -> subcategory mapping if needed
    if (categoryId && !subCategoryId) {
        const categories = parseIds(categoryId);
        const subCats = await SubCategory.find({ category: { $in: categories } }).select('_id');
        if (subCats.length > 0) {
            const subCategoryIds = subCats.map((sc) => sc._id);
            filter.$or = [
                { category: { $in: categories } },
                { subCategory: { $in: subCategoryIds } },
            ];
            delete filter.category;
        }
    }

    // Only apply status filter if not querying for deleted items
    if (status && status !== 'all' && deleted !== 'true') {
        filter.status = status;
    } else if (deleted === 'true') {
        // For deleted items, filter for both inactive (soft deleted) and deleted (hard deleted)
        filter.status = { $in: ['inactive', 'deleted'] };
    }

    // Price
    if (minPrice || maxPrice) {
        filter.price = {};
        if (minPrice) filter.price.$gte = parseFloat(minPrice);
        if (maxPrice) filter.price.$lte = parseFloat(maxPrice);
        if (Object.keys(filter.price).length === 0) delete filter.price;
    }

    if (minRating) filter['rating.averageRating'] = { $gte: parseFloat(minRating) };

    // condition mapping (product vs secondhand)
    if (typeof condition !== 'undefined' && condition !== SECOND_HAND_PRODUCT_CONDITION.ALL) {
        if (condition === SECOND_HAND_PRODUCT_CONDITION.LIKE_NEW) filter.condition = 'like new';
        else if (condition === SECOND_HAND_PRODUCT_CONDITION.GOOD) filter.condition = 'good';
        else if (condition === SECOND_HAND_PRODUCT_CONDITION.FAIR) filter.condition = 'fair';
        else if (condition === SECOND_HAND_PRODUCT_CONDITION.POOR) filter.condition = 'poor';
    }

    // explicit isSecondHand filter (query param) is ignored here because this
    // service always returns second-hand products. We enforce filter.isSecondHand = true.

    // isFeatured
    if (typeof isFeatured !== 'undefined') {
        if (isFeatured === 'true' || isFeatured === true) filter.isFeatured = true;
        else if (isFeatured === 'false' || isFeatured === false) filter.isFeatured = false;
    }

    const sortFieldMap = {
        subCategoryId: 'subCategory',
        categoryId: 'subCategory.category',
        brandId: 'brand',
        userId: 'user',
        price: 'price',
    };
    const actualSortField = sortFieldMap[sortField] || sortField;
    const sort = { [actualSortField]: sortOrder === 'asc' ? 1 : -1 };

    const skip = (page - 1) * size;
    const limit = parseInt(size, 10);

    console.log('getAllProducts filter:', JSON.stringify(filter, null, 2));
    console.log('deleted parameter:', deleted);
    console.log('includeDeleted in filter:', filter.includeDeleted);
    console.log('markedForDeletion in filter:', filter.markedForDeletion);

    // Debug: Check what's actually in the database
    if (deleted === 'true') {
        console.log('=== DATABASE DEBUG ===');

        // Check if there are ANY documents with markedForDeletion = true
        const allDeleted = await SecondHandProduct.find({ markedForDeletion: true }).lean();
        console.log('Total documents with markedForDeletion=true:', allDeleted.length);

        if (allDeleted.length > 0) {
            console.log('Sample deleted doc:', {
                _id: allDeleted[0]._id,
                name: allDeleted[0].name,
                markedForDeletion: allDeleted[0].markedForDeletion,
                status: allDeleted[0].status,
                deletionDate: allDeleted[0].deletionDate
            });
        }

        // Test direct MongoDB query (bypassing plugin completely)
        const rawCollection = SecondHandProduct.collection;
        const rawDeleted = await rawCollection.find({
            markedForDeletion: true,
            status: { $in: ['inactive', 'deleted'] }
        }).limit(5).toArray();
        console.log('Raw MongoDB query results (inactive/deleted):', rawDeleted.length);

        if (rawDeleted.length > 0) {
            console.log('Raw deleted doc:', {
                _id: rawDeleted[0]._id,
                name: rawDeleted[0].name,
                markedForDeletion: rawDeleted[0].markedForDeletion,
                status: rawDeleted[0].status
            });
        } console.log('==================');
    }

    // Optimize pipeline for deleted items (minimal lookups)
    const isDeletedQuery = deleted === 'true';

    const pipeline = [
        { $match: filter },
        { $sort: sort },
        { $skip: skip },
        { $limit: limit },
    ];

    // Add lookups only for active items (not deleted), deleted items get minimal data
    if (!isDeletedQuery) {
        pipeline.push(
            // populate arrays/refs via lookups
            {
                $lookup: {
                    from: 'categories',
                    localField: 'category',
                    foreignField: '_id',
                    as: 'category',
                },
            },
            {
                $lookup: {
                    from: 'subcategories',
                    localField: 'subCategory',
                    foreignField: '_id',
                    as: 'subCategory',
                },
            },
            {
                $lookup: {
                    from: 'brands',
                    localField: 'brand',
                    foreignField: '_id',
                    as: 'brand',
                },
            },
            { $unwind: { path: '$brand', preserveNullAndEmptyArrays: true } },
            {
                $lookup: {
                    from: 'users',
                    localField: 'user',
                    foreignField: '_id',
                    as: 'user',
                },
            },
            { $unwind: { path: '$user', preserveNullAndEmptyArrays: true } },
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
    }

    // Execute aggregation with the filter (plugin will handle includeDeleted flag)
    const products = await SecondHandProduct.aggregate(pipeline);

    // Get total count with same filter (create a deep copy to avoid reference issues)
    const countFilter = JSON.parse(JSON.stringify(filter));
    const countPipeline = [{ $match: countFilter }, { $count: 'total' }];
    const countResult = await SecondHandProduct.aggregate(countPipeline);
    // const totalRecords = countResult[0]?.total || 0;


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

    const totalRecordsForCurrentFilter = await SecondHandProduct.countDocuments(filter);

    const baseCountFilter = {
        status: { $in: ["active", "inactive"] },
        markedForDeletion: false
    };

    if (userId) {
        baseCountFilter.vendor = { $in: parseIds(userId) };
    }

    const totalRecords = await SecondHandProduct.countDocuments(baseCountFilter);
    const activeRecords = await SecondHandProduct.countDocuments({
        ...baseCountFilter,
        status: 'active'
    });
    const inactiveRecords = await SecondHandProduct.countDocuments({
        ...baseCountFilter,
        status: 'inactive'
    });


    return { products, totalRecords, activeRecords, inactiveRecords, totalRecordsForCurrentFilter };
};

/**
 * Get single product by id. Populates user for user products and user for second-hand.
 */
export const getProductByIdService = async (id) => {
    if (!mongoose.Types.ObjectId.isValid(id)) {
        throw new HTTP422Error('Invalid product ID.');
    }

    // Query second-hand products only (no user/variants fields)
    const product = await SecondHandProduct.findById(id)
        .populate({
            path: 'category',
            select: '_id name slug status',
        })
        .populate({
            path: 'subCategory',
            select: '_id name slug status category',
            populate: {
                path: 'category',
                select: '_id name slug status',
            },
        })
        .populate('brand', '_id name')
        .populate('user', '_id name email')
        .populate('uom')
        .lean();

    if (!product) throw new HTTP404Error('Product not found.');
    return product;
};

/**
 * Delete (hard) product.
 * For hard delete, mark as delete only do not move media to deleted
 */
export const deleteProductService = async (id) => {
    if (!mongoose.Types.ObjectId.isValid(id)) {
        throw new HTTP422Error('Invalid product ID.');
    }

    // Find product even if soft-deleted (using plugin option, not filter)
    const product = await SecondHandProduct.findById(id).setOptions({ includeDeleted: true });
    if (!product) throw new HTTP404Error('Product not found.');

    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        product.status = 'deleted';
        product.markedForDeletion = true;
        product.deletionDate = new Date();

        // Do NOT move medias or thumbnails for soft delete

        await product.save({ session });

        await session.commitTransaction();
        return {
            success: true,
            message: `Product soft deleted successfully.`,
        };
    } catch (error) {
        await session.abortTransaction();
        console.error('Delete product failed:', error);
        throw new Error(`Product deletion failed: ${error.message}`);
    } finally {
        session.endSession();
    }
};

/**
 * Restore a soft-deleted econd-hand product
 */
export const restoreProductService = async (id) => {
    if (!mongoose.Types.ObjectId.isValid(id)) {
        throw new HTTP422Error('Invalid product ID.');
    }

    // Find product even if soft-deleted
    const product = await SecondHandProduct.findOne({ _id: id, includeDeleted: true });
    if (!product) throw new HTTP404Error('Product not found.');

    if (!product.markedForDeletion) {
        throw new HTTP422Error('Product is not marked for deletion.');
    }

    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        product.status = 'active';
        product.markedForDeletion = false;
        product.deletionDate = null;
        await product.save({ session });

        await session.commitTransaction();
        return product;
    } catch (error) {
        await session.abortTransaction();
        console.error('Restore product failed:', error);
        throw new Error(`Product restoration failed: ${error.message}`);
    } finally {
        session.endSession();
    }
};
