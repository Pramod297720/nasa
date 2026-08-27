// controller/subcategoryController.js

import asyncHandler from "express-async-handler";
import { SubCategory } from "../model/subcategory.js";
import { Category } from "../model/category.js";
import { Product } from "../model/product.js";
import { HTTP422Error, HTTP404Error } from "../errors/httpErrors.js";
import { createSubCategorySchema, updateSubCategorySchema } from "../validators/subCategorySchema.js";
import { copyFileInCloudinary, deleteFileFromCloudinary } from "../services/cloudinary.js";
import { mapIds } from "../utils/mapIds.js";

// Get all subcategories
export const getSubCategories = async (req, res, next) => {
    try {
        const {
            page = 1,
            size = 10,
            searchTerm,
            sortField = "name",
            sortOrder = "desc",
            status = "active",
            deleted = "false",

        } = req.query;

        const parsedPage = Math.max(Number.parseInt(page, 10) || 1, 1);
        const parsedSize = Math.max(Number.parseInt(size, 10) || 10, 1);

        const filter = {};
        if (searchTerm) {
            filter.$or = [
                { name: { $regex: searchTerm, $options: "i" } },
                { category: { $in: await Category.find({ name: { $regex: searchTerm, $options: "i" } }).distinct('_id') } }
            ];

        }

        if (status && status !== "all") {
            filter.status = status;
        }
        // Deleted filter
        if (deleted === "true") {
            // Show only deleted
            filter.markedForDeletion = true;
            filter.includeDeleted = true;
            filter.status = 'inactive';
        }

        const sort = {
            [sortField]: sortOrder === "asc" ? 1 : -1,
        };

        const subcategories = await SubCategory.find(filter)
            .populate('category')
            .sort(sort)
            .skip((parsedPage - 1) * parsedSize)
            .limit(parsedSize).lean({ virtuals: true });

        const totalRecordsForCurrentFilter = await SubCategory.countDocuments(filter);
        const totalRecords = await SubCategory.countDocuments({
            status: { $in: ["active", "inactive"] }
        });
        const activeRecords = await SubCategory.countDocuments({ status: 'active' });
        const inactiveRecords = await SubCategory.countDocuments({ status: 'inactive' });
        return res.status(200).json({
            success: true,
            message: "SubCategories fetched successfully",
            data: mapIds(subcategories),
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
        console.error("Error fetching subcategories:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch subcategories",
            error: error.message,
        });
    }
};

// Get subcategory by ID
export const getSubCategoryById = asyncHandler(async (req, res) => {
    const subcategory = await SubCategory.findById(req.params.id).populate('category');
    if (!subcategory) {
        throw new HTTP404Error('SubCategory not found');
    }
    const subcategoryObj = subcategory.toObject ? subcategory.toObject({ virtuals: true }) : subcategory;
    return res.status(200).json(mapIds(subcategoryObj));
});

// Create subcategory
export const createSubCategory = asyncHandler(async (req, res, next) => {
    const parsed = createSubCategorySchema.safeParse(req.body);
    if (!parsed.success) {
        console.error("SubCategory creation validation failed:", parsed.error);
        throw new HTTP422Error(parsed.error.errors.map(e => `${e.message} at ${e.path.join('.')}`).join(', '));
    }
    const { name, image, status, categoryId } = parsed.data;
    let movedImage = null;
    try {
        if (image) {
            const copyResult = await copyFileInCloudinary({
                fileUrl: image.url, publicId: image.publicId, resourceType: image.resourceType, targetFolderPath: `subcategories`,
            });


            movedImage = {
                url: copyResult.fileUrl,
                publicId: copyResult.publicId,
                resourceType: copyResult.resourceType || 'image',
                altText: image.altText || name,
            };
        }

        const newSubCategory = new SubCategory({
            name,
            image: movedImage,
            status: status || 'active',
            category: categoryId,
        });
        await newSubCategory.save();
        const newSubCategoryObj = newSubCategory.toObject ? newSubCategory.toObject({ virtuals: true }) : newSubCategory;
        res.status(201).json({ success: true, message: 'SubCategory created successfully.', data: mapIds(newSubCategoryObj) });
    } catch (error) {
        console.error("Error creating subcategory:", error);
        if (movedImage) {
            await deleteFileFromCloudinary(
                movedImage.publicId,
                movedImage.resourceType || 'image');
        }
        next(error);
    }
});

// Update subcategory
export const updateSubCategory = asyncHandler(async (req, res, next) => {
    const parsed = updateSubCategorySchema.safeParse(req.body);
    if (!parsed.success) {
        console.error("SubCategory update validation failed:", parsed.error);
        throw new HTTP422Error(parsed.error.errors.map(e => e.message).join(', '));
    }
    const data = parsed.data;
    const { name, image, status, categoryId } = data;
    const subcategory = await SubCategory.findById(req.params.id);
    if (!subcategory) {
        throw new HTTP404Error('SubCategory not found');
    }
    let movedImage = null;
    let oldImage = null;
    try {
        if (image && image.publicId !== subcategory.image?.publicId) {
            const copyResult = await copyFileInCloudinary({
                fileUrl: image.url, publicId: image.publicId, resourceType: image.resourceType, targetFolderPath: `subcategories`,
            });

            oldImage = subcategory.image;
            movedImage = {
                url: copyResult.fileUrl,
                publicId: copyResult.publicId,
                resourceType: copyResult.resourceType || 'image',
                altText: image.altText || name,
            };
        }
        const updatedSubCategory = await SubCategory.findByIdAndUpdate(req.params.id, {
            name: name,
            image: movedImage || subcategory.image,
            status: status || subcategory.status,
            category: categoryId || subcategory.category,
        }, { new: true, runValidators: true });
        if (!updatedSubCategory) {
            throw new HTTP404Error('SubCategory not found');
        }

        if (oldImage?.publicId) {
            await deleteFileFromCloudinary(oldImage.publicId, oldImage.resourceType || 'image');
        }

        const updatedSubCategoryObj = updatedSubCategory.toObject ? updatedSubCategory.toObject({ virtuals: true }) : updatedSubCategory;
        res.status(200).json({ success: true, message: 'SubCategory updated successfully.', data: mapIds(updatedSubCategoryObj) });
    } catch (error) {
        console.error("Error updating subcategory image:", error);
        if (movedImage?.publicId) {
            await deleteFileFromCloudinary(movedImage.publicId, movedImage.resourceType || 'image');
        }
        next(error);
    }
});

// Soft delete subcategory (status to inactive)
export const deleteSubCategory = asyncHandler(async (req, res, next) => {
    const subCategoryId = req.params.id;
    const type = req.query.type;
    const session = await SubCategory.startSession();
    session.startTransaction();
    try {
        if (type !== "hard") {
            const subcategory = await SubCategory.findById(subCategoryId);
            if (!subcategory) {
                throw new HTTP404Error('SubCategory not found');
            }
            subcategory.status = 'inactive';
            await subcategory.save();
            // keep parity with other controllers and commit the session
            await session.commitTransaction();
            const subcategoryObj = subcategory.toObject ? subcategory.toObject({ virtuals: true }) : subcategory;
            try { session.endSession(); } catch (e) { console.error('Error ending session:', e); }
            res.status(200).json({ message: 'SubCategory soft-deleted (status set to inactive)', data: mapIds(subcategoryObj) });
        } else {
            // hard delete: mark for deletion and unset references on products
            const subcategory = await SubCategory.findById(subCategoryId).session(session);
            if (!subcategory) {
                throw new HTTP404Error('SubCategory not found');
            }
            subcategory.status = 'inactive';
            subcategory.markedForDeletion = true;
            subcategory.deletionDate = new Date();

            // Unset subCategory references from products
            await Product.updateMany({ subCategory: subCategoryId }, { $unset: { subCategory: "" } }, { session });
            await subcategory.save({ session });
            await session.commitTransaction();
            const subcategoryObj = subcategory.toObject ? subcategory.toObject({ virtuals: true }) : subcategory;
            try { session.endSession(); } catch (e) { console.error('Error ending session:', e); }
            res.status(200).json({ message: 'SubCategory marked for deletion', success: true, data: mapIds(subcategoryObj) });
        }
    } catch (error) {
        console.error("Error deleting subcategory:", error);
        if (session) {
            try {
                if (typeof session.inTransaction === 'function' && session.inTransaction()) {
                    await session.abortTransaction();
                }
            } catch (abortErr) {
                console.error('Error aborting transaction:', abortErr);
            } finally {
                try { session.endSession(); } catch (endErr) { console.error('Error ending session:', endErr); }
            }
        }
        next(error);
    }
});


// Restore SubCategory that was marked for deletion
export const restoreSubCategory = asyncHandler(async (req, res, next) => {
    const subCategoryId = req.params.id;

    // Find subcategory even if soft-deleted
    const subcategory = await SubCategory.findOne({ _id: subCategoryId, includeDeleted: true });

    if (!subcategory) {
        throw new HTTP404Error('SubCategory not found or not marked for deletion');
    }

    if (!subcategory.markedForDeletion) {
        return res.status(400).json({
            success: false,
            message: 'SubCategory is not marked for deletion'
        });
    }

    // Restore the subcategory
    subcategory.markedForDeletion = false;
    subcategory.deletionDate = null;
    subcategory.status = 'active';
    await subcategory.save();
    const restoredObj = subcategory.toObject ? subcategory.toObject({ virtuals: true }) : subcategory;
    res.status(200).json({
        success: true,
        message: 'SubCategory restored successfully',
        data: mapIds(restoredObj),
    });
});