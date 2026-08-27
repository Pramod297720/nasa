import mongoose from "mongoose";
import asyncHandler from "express-async-handler";
import { Category } from "../model/category.js";
import { HTTP422Error, HTTP404Error } from "../errors/httpErrors.js";
import { createCategorySchema, updateCategorySchema } from "../validators/categorySchema.js";
import { copyFileInCloudinary, deleteFileFromCloudinary } from "../services/cloudinary.js";
import { SubCategory } from "../model/subcategory.js";
import { mapIds } from "../utils/mapIds.js";


export const getCategories = async (req, res, next) => {
    try {
        const {
            page = 1,
            size = 10,
            searchTerm,
            sortField = "listingOrder",
            sortOrder = "desc",
            status = "active",
            ordered = "false",
            deleted = "false"
        } = req.query;

        const parsedPage = Math.max(Number.parseInt(page, 10) || 1, 1);
        const parsedSize = Math.max(Number.parseInt(size, 10) || 10, 1);

        const filter = {};
        if (searchTerm) {
            filter.name = { $regex: searchTerm, $options: "i" };
        }
        if (status && status !== "all") {
            filter.status = status;
        }
        // Deleted filter
        if (deleted === "true") {
            // Show only deleted items
            filter.markedForDeletion = true;
            filter.includeDeleted = true;
            filter.status = 'inactive';
        }

        let sort = {
            [sortField]: sortOrder === "asc" ? 1 : -1,
        };

        if (sortField === "listingOrder") {
            sort = {
                isZeroOrMissing: 1, // missing or 0 go last
                listingOrder: sortOrder === "asc" ? 1 : -1,
            };
        }

        let categories;

        // 🔹 Special ordered mode (homepage grid) or normal paginated mode
        if (ordered === "true") {
            // If ordered mode, modify the query to get ordered items first
            const orderedQuery = { ...filter };
            if (!orderedQuery.order) {
                orderedQuery.order = { $gte: 1, $lte: 5 };
            }

            // Get ordered items (1-5)
            const orderedItems = await Category.find(orderedQuery)
                .populate('subcategories', '_id name status')
                .sort({ order: 1 })
                .limit(5);

            // If we don't have 5 items, get additional items based on listingOrder
            if (orderedItems.length < 5) {
                const excludeIds = orderedItems.map(item => item._id);
                const additionalItems = await Category.find(
                    {
                        ...filter,
                        _id: { $nin: excludeIds },
                        $or: [
                            { order: { $exists: false } },
                            { order: null },
                            { order: { $lt: 1 } },
                            { order: { $gt: 5 } }
                        ]
                    }
                )
                    .populate('subcategories', '_id name status')
                    .sort({ listingOrder: 1 })
                    .limit(5 - orderedItems.length);

                categories = [...orderedItems, ...additionalItems];
            } else {
                categories = orderedItems;
            }
        } else {
            // 🔹 Normal paginated mode
            categories = await Category.find(filter)
                .populate('subcategories', '_id name status')
                .sort(sort)
                .skip((parsedPage - 1) * parsedSize)
                .limit(parsedSize).lean({ virtuals: true });
        }

        // Count (only relevant in normal mode, for pagination UI)
        const totalRecords = await Category.countDocuments({
            status: { $in: ["active", "inactive"] }
        });

        const activeRecords = await Category.countDocuments({ status: 'active' });

        const inactiveRecords = await Category.countDocuments({ status: 'inactive' });
        const totalRecordsForCurrentFilter = ordered === "true" ?
            categories.length :
            await Category.countDocuments(filter);
        // Ensure we pass plain objects (not Mongoose Documents) to mapIds to avoid
        // recursive traversal of Mongoose prototypes which can cause a stack overflow.
        let categoriesForMap = categories;
        if (Array.isArray(categories) && categories.length > 0 && typeof categories[0].toObject === 'function') {
            categoriesForMap = categories.map(c => c.toObject({ virtuals: true }));
        }

        return res.status(200).json({
            success: true,
            message: "Categories fetched successfully",
            data: mapIds(categoriesForMap),
            pagination: {
                totalRecords,
                activeRecords,
                inactiveRecords,
                totalRecordsForCurrentFilter,
                page: parsedPage,
                size: parsedSize,
                totalPages: Math.ceil(totalRecords / parsedSize),

            },
        });
    } catch (error) {
        console.error("Error fetching categories:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch categories",
            error: error.message,
        });
    }
};

export const getCategoryById = asyncHandler(async (req, res) => {
    const category = await Category.findById(req.params.id).lean(); // use lean for plain object

    if (!category) {
        throw new HTTP404Error("Category not found");
    }

    // Fetch subcategories linked to this category
    const subcategories = await SubCategory.find({ category: category._id }).lean();

    // Embed into category
    category.subcategories = subcategories;

    res.status(200).json(mapIds(category));
});

export const getSubcategoriesByCategoryId = asyncHandler(async (req, res, next) => {
    const categoryId = req.params.id;
    // validate categoryId early
    if (!mongoose.Types.ObjectId.isValid(categoryId)) {
        throw new HTTP422Error('Invalid category ID');
    }
    try {
        const category = await Category.findById(categoryId).lean();
        if (!category) {
            throw new HTTP404Error('Category not found');
        }
        const subcategories = await SubCategory.find({ category: categoryId }).lean();
        res.status(200).json({
            success: true,
            message: 'Subcategories fetched successfully',
            data: mapIds(subcategories)
        });
    }
    catch (error) {
        console.error("Error fetching subcategories:", error);
        next(error);
    }
});
// Create category
export const createCategory = asyncHandler(async (req, res, next) => {

    // use zod. createCategorySchema
    const parsed = createCategorySchema.safeParse(req.body);
    if (!parsed.success) {
        console.error("Product creation validation failed:", parsed.error);
        throw new HTTP422Error(parsed.error.errors.map(e => e.message).join(', '));
    }
    const data = parsed.data;
    const {
        name, image, status
    } = data;

    // copy in cloudinary format
    let movedImage = null;
    try {
        if (image) {
            const copyResult = await copyFileInCloudinary({
                fileUrl: image.url,
                publicId: image.publicId, resourceType: image.resourceType, targetFolderPath: `categories`,
            })

            movedImage = {
                url: copyResult.fileUrl,
                publicId: copyResult.publicId,
                resourceType: copyResult.resourceType || 'image',
                altText: image.altText || name,
            };
        }

        const newCategory = new Category({
            name: name,
            image: movedImage,
            status: status || 'active',
            backgroundColor: data.backgroundColor || null,
            listingOrder: data.listingOrder || null,

        });
        if (data.order) {
            newCategory.order = data.order;
        }
        await newCategory.save();
        // convert to plain object before mapping ids
        const newCategoryObj = newCategory.toObject ? newCategory.toObject({ virtuals: true }) : newCategory;
        res.status(201).json({ success: true, message: 'Category created successfully.', data: mapIds(newCategoryObj) });
    } catch (error) {
        console.error("Error creating category:", error);
        if (movedImage) {
            await deleteFileFromCloudinary(
                movedImage.publicId,
                movedImage.resourceType || 'image');
        }
        next(error);
    }
});



// Update category
export const updateCategory = asyncHandler(async (req, res, next) => {
    const parsed = updateCategorySchema.safeParse(req.body);
    if (!parsed.success) {
        console.error("Category update validation failed:", parsed.error);
        throw new HTTP422Error(parsed.error.errors.map(e => e.message + ` at ${e.path.join('.')}`).join(', '));
    }
    const data = parsed.data;
    const { name, image, status, backgroundColor, order } = data;
    const category = await Category.findById(req.params.id);
    if (!category) {
        throw new HTTP404Error('Category not found');
    }
    let movedImage = null;
    let oldImage = null;
    try {
        if (image && image.publicId !== category.image?.publicId) {
            // meaning new iamge is different from old one
            //  copy the new image to the categories folder
            const copyResult = await copyFileInCloudinary({
                fileUrl: image.url,
                publicId: image.publicId, resourceType: image.resourceType, targetFolderPath: `categories`,
            });
            oldImage = category.image; // save old image to delete later
            movedImage = {
                url: copyResult.fileUrl,
                publicId: copyResult.publicId,
                resourceType: copyResult.resourceType || 'image',
                altText: image.altText || name,
            }
        }
        const updatedCategory = await Category.findByIdAndUpdate(req.params.id, {
            name: name,
            image: movedImage || category.image, // use new image if provided, otherwise keep old one
            status: status || category.status,
            backgroundColor: backgroundColor || category.backgroundColor,
            order: typeof order === 'undefined' ? null : order,
            listingOrder: data.listingOrder || category.listingOrder,
            // use new status if provided, otherwise keep old one
        }, { new: true, runValidators: true });
        if (!updatedCategory) {
            throw new HTTP404Error('Category not found');
        }

        // delete old image from cloudinary if it exists
        if (oldImage?.publicId) {
            await deleteFileFromCloudinary(oldImage.publicId, oldImage.resourceType || 'image');
        }

        // ensure plain object before mapping ids
        const updatedCategoryObj = updatedCategory.toObject ? updatedCategory.toObject({ virtuals: true }) : updatedCategory;
        res.status(200).json({ success: true, message: 'Category updated successfully.', data: mapIds(updatedCategoryObj) });
    } catch (error) {
        console.error("Error updating category image:", error);
        if (movedImage?.publicId) {
            // if there was an error, delete the new image from cloudinary
            await deleteFileFromCloudinary(movedImage.publicId, movedImage.resourceType || 'image');
        }
        next(error);
    }
}
);

// Soft delete category (status to inactive)
export const deleteCategory = asyncHandler(async (req, res) => {
    const categoryId = req.params.id;
    const type = req.query.type;
    console.log("Delete category id", categoryId, "type:", type);
    // validate categoryId and convert to ObjectId
    if (!mongoose.Types.ObjectId.isValid(categoryId)) {
        throw new HTTP422Error('Invalid category ID');
    }
    const oid = new mongoose.Types.ObjectId(categoryId);
    // get mongoose session
    const session = await Category.startSession();
    session.startTransaction();
    try {
        if (type !== "hard") {
            // Find the category even if already soft-deleted so the operation is idempotent
            const category = await Category.findOne({ _id: oid }).session(session);
            console.log("Soft deleting category:", category);
            if (!category) {
                throw new HTTP404Error('Category not found');
            }

            // Soft delete: set status to inactive only
            category.status = 'inactive';
            await category.save({ session });

            // Update related subcategories (soft-delete behaviour: set status inactive only)
            await SubCategory.updateMany(
                { category: oid },
                {
                    status: 'inactive'
                },
                { session }
            );

            await session.commitTransaction();
            // convert to plain object before mapping ids to avoid recursive mongoose document structures
            const resultObj = category.toObject({ virtuals: true });
            session.endSession();

            res.status(200).json({
                success: true,
                message: 'Category and related subcategories soft-deleted',
                data: mapIds(resultObj)
            });
        } else {
            // For hard deletes also allow finding already-marked documents
            const category = await Category.findOne({ _id: oid, includeDeleted: true }).session(session);
            if (!category) {
                throw new HTTP404Error('Category not found');
            }

            // Hard delete: mark for deletion and set deletion date
            category.status = 'inactive';
            category.markedForDeletion = true;
            category.deletionDate = new Date();

            // Mark all related subcategories for deletion
            await SubCategory.updateMany(
                { category: oid },
                {
                    status: 'inactive',
                    markedForDeletion: true,
                    deletionDate: new Date()
                },
                { session }
            );

            // Delete cloudinary image if exists
            if (category.image?.publicId) {
                await deleteFileFromCloudinary(
                    category.image.publicId,
                    category.image.resourceType || 'image'
                );
            }

            await category.save({ session });
            await session.commitTransaction();
            const resultObj = category.toObject({ virtuals: true });
            session.endSession();

            res.status(200).json({
                success: true,
                message: 'Category and related subcategories marked for deletion',
                data: mapIds(resultObj)
            });
        }
    } catch (error) {
        console.error("Error deleting category:", error);
        if (session) {
            try {
                if (session.inTransaction()) {
                    await session.abortTransaction();
                }
            } catch (abortErr) {
                // log and continue to ensure session is ended
                console.error('Error aborting transaction:', abortErr);
            } finally {
                try {
                    session.endSession();
                } catch (endErr) {
                    console.error('Error ending session:', endErr);
                }
            }
        }
        throw error;
    }
});

// Restore a soft-deleted category
export const restoreCategory = asyncHandler(async (req, res, next) => {
    const categoryId = req.params.id;
    let session = null;

    // validate categoryId
    if (!mongoose.Types.ObjectId.isValid(categoryId)) {
        throw new HTTP422Error('Invalid category ID');
    }
    const oid = new mongoose.Types.ObjectId(categoryId);

    try {
        // Start transaction
        session = await Category.startSession();
        session.startTransaction();

        // Find category with explicit filter for deleted items
        const category = await Category.findOne({
            _id: oid,
            markedForDeletion: true,
            includeDeleted: true
        }).session(session);

        if (!category) {
            throw new HTTP404Error('Category not found or not marked for deletion');
        }

        // Restore the category
        category.status = 'active';
        category.markedForDeletion = false;
        category.deletionDate = null;
        await category.save({ session });

        // Restore all related subcategories
        await SubCategory.updateMany(
            {
                category: oid,
                markedForDeletion: true
            },
            {
                markedForDeletion: false,
                deletionDate: null,
                status: 'active'
            },
            { session }
        );

        // Commit the transaction and cleanup
        await session.commitTransaction();
        // convert to plain object before mapping ids to avoid recursion
        const restoredObj = category.toObject ? category.toObject({ virtuals: true }) : category;
        res.status(200).json({
            success: true,
            message: 'Category and related subcategories restored successfully',
            data: mapIds(restoredObj)
        });
    } catch (error) {
        // If there's an error and we have an active session, abort the transaction
        if (session) {
            try {
                if (typeof session.inTransaction === 'function' && session.inTransaction()) {
                    await session.abortTransaction();
                }
            } catch (abortError) {
                console.error('Error aborting transaction:', abortError);
            }
        }
        next(error);
    } finally {
        // Always end the session if it exists
        if (session) {
            try {
                session.endSession();
            } catch (endErr) {
                console.error('Error ending session:', endErr);
            }
        }
    }
});

// Get subcategories by multiple category IDs
export const getSubcategoriesByCategoriesId = asyncHandler(async (req, res, next) => {
    const {
        ids,
        page = 1,
        size = 10,
        searchTerm,
        sortField = "name",
        sortOrder = "desc",
        status = "active"
    } = req.query;

    // Validate ids parameter - if not provided, return empty result
    if (!ids || ids.trim() === '') {
        return res.status(200).json({
            success: true,
            message: 'No category IDs provided',
            data: [],
            pagination: {
                totalRecords: 0,
                page: Number.parseInt(page),
                size: Number.parseInt(size),
                totalPages: 0
            },
            categoryInfo: {
                requested: 0,
                valid: 0,
                validIds: [],
                skippedIds: []
            }
        });
    }

    // Parse comma-separated IDs
    const categoryIds = ids.split(',').map(id => id.trim()).filter(id => id);

    if (categoryIds.length === 0) {
        return res.status(200).json({
            success: true,
            message: 'No valid category IDs after parsing',
            data: [],
            pagination: {
                totalRecords: 0,
                page: Number.parseInt(page),
                size: Number.parseInt(size),
                totalPages: 0
            },
            categoryInfo: {
                requested: 0,
                valid: 0,
                validIds: [],
                skippedIds: []
            }
        });
    }


    const validCategoryIds = categoryIds.filter(id => mongoose.Types.ObjectId.isValid(id));

    if (validCategoryIds.length === 0) {
        return res.status(200).json({
            success: true,
            message: 'No valid category IDs provided',
            data: [],
            pagination: {
                totalRecords: 0,
                page: parseInt(page),
                size: parseInt(size),
                totalPages: 0
            },
            validIds: [],
            skippedIds: categoryIds
        });
    }

    const parsedPage = Math.max(parseInt(page, 10) || 1, 1);
    const parsedSize = Math.max(parseInt(size, 10) || 10, 1);

    try {
        // Check which category IDs actually exist in database
        const existingOids = validCategoryIds.map(id => new mongoose.Types.ObjectId(id));
        const existingCategories = await Category.find({
            _id: { $in: existingOids },
            ...(status !== 'all' && { status })
        }).select('_id name');

        const existingCategoryIds = existingCategories.map(cat => cat._id.toString());
        const skippedIds = categoryIds.filter(id => !existingCategoryIds.includes(id));

        // Build filter for subcategories
        const filter = {
            category: { $in: existingCategoryIds }
        };

        if (searchTerm) {
            filter.$or = [
                { name: { $regex: searchTerm, $options: "i" } },
                { description: { $regex: searchTerm, $options: "i" } }
            ];
        }

        if (status !== 'all') {
            filter.status = status;
        }

        // Build sort object
        const sort = {
            [sortField]: sortOrder === "asc" ? 1 : -1,
        };

        // Get subcategories with pagination
        const subcategories = await SubCategory.find(filter)
            .populate('category', 'name slug status')
            .sort(sort)
            .skip((parsedPage - 1) * parsedSize)
            .limit(parsedSize);

        const totalRecords = await SubCategory.countDocuments(filter);

        res.status(200).json({
            success: true,
            message: 'Subcategories fetched successfully',
            data: mapIds(subcategories),
            pagination: {
                totalRecords,
                page: parsedPage,
                size: parsedSize,
                totalPages: Math.ceil(totalRecords / parsedSize),
            },
            categoryInfo: {
                requested: categoryIds.length,
                valid: existingCategoryIds.length,
                validIds: existingCategoryIds,
                skippedIds: skippedIds
            }
        });

    } catch (error) {
        console.error('Error fetching subcategories by category IDs:', error);
        next(error);
    }
});

