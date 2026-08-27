// controller/serviceSubCategoryController.js

import asyncHandler from "express-async-handler";
import { ServiceSubCategory } from "../model/serviceSubCategory.js";
import { ServiceCategory } from "../model/serviceCategory.js";
import { HTTP422Error, HTTP404Error } from "../errors/httpErrors.js";
import { createServiceSubCategorySchema, updateServiceSubCategorySchema } from "../validators/serviceSubCategorySchema.js";
import { copyFileInCloudinary, deleteFileFromCloudinary } from "../services/cloudinary.js";
import { mapIds } from "../utils/mapIds.js";

// Get all service subcategories
export const getServiceSubCategories = async (req, res, next) => {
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
                { serviceCategory: { $in: await ServiceCategory.find({ name: { $regex: searchTerm, $options: "i" } }).distinct('_id') } }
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
        const subcategories = await ServiceSubCategory.find(filter)
            .populate({ path: 'serviceCategory', model: 'ServiceCategory' })
            .sort(sort)
            .skip((parsedPage - 1) * parsedSize)
            .limit(parsedSize);

        const totalRecordsForCurrentFilter = await ServiceSubCategory.countDocuments(filter);
        const totalRecords = await ServiceSubCategory.countDocuments({
            status: { $in: ["active", "inactive"] }
        });
        const activeRecords = await ServiceCategory.countDocuments({ status: 'active' });

        const inactiveRecords = await ServiceSubCategory.countDocuments({ status: 'inactive' });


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
    const subcategory = await ServiceSubCategory.findById(req.params.id).populate({ path: 'serviceCategory', model: 'ServiceCategory' });
    if (!subcategory) {
        throw new HTTP404Error('ServiceSubCategory not found');
    }
    res.status(200).json(subcategory);
});

// Create subcategory
export const createSubCategory = asyncHandler(async (req, res, next) => {
    const parsed = createServiceSubCategorySchema.safeParse(req.body);
    if (!parsed.success) {
        console.error("SubCategory creation validation failed:", parsed.error);
        throw new HTTP422Error(parsed.error.errors.map(e => `${e.message} at ${e.path.join('.')}`).join(', '));
    }
    const { name, image, status, serviceCategory } = parsed.data;
    let movedImage = null;
    try {
        if (image) {
            const copyResult = await copyFileInCloudinary({
                fileUrl: image.url, publicId: image.publicId, resourceType: image.resourceType, targetFolderPath: `serviceSubCategories`,
            });


            movedImage = {
                url: copyResult.fileUrl,
                publicId: copyResult.publicId,
                resourceType: copyResult.resourceType || 'image',
                altText: image.altText || name,
            };
        }

        const newServiceSubCategory = new ServiceSubCategory({
            name,
            image: movedImage,
            status: status || 'active',
            serviceCategory,
        });
        await newServiceSubCategory.save();
        res.status(201).json({ success: true, message: 'ServiceSubCategory created successfully.', data: mapIds(newServiceSubCategory) });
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
    const parsed = updateServiceSubCategorySchema.safeParse(req.body);
    if (!parsed.success) {
        console.error("SubCategory update validation failed:", parsed.error);
        throw new HTTP422Error(parsed.error.errors.map(e => e.message).join(', '));
    }
    const data = parsed.data;
    const { name, image, status, serviceCategory } = data;
    const subcategory = await ServiceSubCategory.findById(req.params.id);
    if (!subcategory) {
        throw new HTTP404Error('SubCategory not found');
    }
    let movedImage = null;
    let oldImage = null;
    try {
        if (image && image.publicId !== subcategory.image?.publicId) {
            const copyResult = await copyFileInCloudinary({
                fileUrl: image.url, publicId: image.publicId, resourceType: image.resourceType, targetFolderPath: `serviceSubCategories`,
            });

            oldImage = subcategory.image;
            movedImage = {
                url: copyResult.fileUrl,
                publicId: copyResult.publicId,
                resourceType: copyResult.resourceType || 'image',
                altText: image.altText || name,
            };
        }
        const updatedServiceSubCategory = await ServiceSubCategory.findByIdAndUpdate(req.params.id, {
            name: name,
            image: movedImage || subcategory.image,
            status: status || subcategory.status,
            serviceCategory: serviceCategory || subcategory.serviceCategory,
        }, { new: true, runValidators: true });
        if (!updatedServiceSubCategory) {
            throw new HTTP404Error('ServiceSubCategory not found');
        }
        if (oldImage?.publicId) {
            await deleteFileFromCloudinary(oldImage.publicId, oldImage.resourceType || 'image');
        }
        res.status(200).json({ success: true, message: 'ServiceSubCategory updated successfully.', data: mapIds(updatedServiceSubCategory) });
    } catch (error) {
        console.error("Error updating subcategory image:", error);
        if (movedImage?.publicId) {
            await deleteFileFromCloudinary(movedImage.publicId, movedImage.resourceType || 'image');
        }
        next(error);
    }
});

// Soft delete or mark for deletion based on type parameter
export const deleteSubCategory = asyncHandler(async (req, res, next) => {
    console.log("Delete SubCategory called");
    const subCategoryId = req.params.id;
    const type = req.query.type;
    const session = await ServiceSubCategory.startSession();
    session.startTransaction();
    try {
        if (type !== "hard") {
            const subcategory = await ServiceSubCategory.findById(subCategoryId);
            if (!subcategory) {
                throw new HTTP404Error('ServiceSubCategory not found');
            }
            subcategory.status = 'inactive';
            await subcategory.save();
            // Keep parity with other controllers and commit the session
            await session.commitTransaction();
            session.endSession();
            res.status(200).json({ message: 'ServiceSubCategory soft-deleted (status set to inactive)', data: mapIds(subcategory), success: true });
        } else {
            // Hard delete: mark for deletion and unset references
            const subcategory = await ServiceSubCategory.findById(subCategoryId).session(session);
            if (!subcategory) {
                throw new HTTP404Error('ServiceSubCategory not found');
            }
            subcategory.status = 'inactive';
            subcategory.markedForDeletion = true;
            subcategory.deletionDate = new Date();

            await subcategory.save({ session });
            await session.commitTransaction();
            session.endSession();
            res.status(200).json({ message: 'ServiceSubCategory marked for deletion', success: true, data: subcategory });
        }
    } catch (error) {
        console.error("Error deleting subcategory:", error);
        if (session) {
            await session.abortTransaction();
            session.endSession();
        }
        next(error);
    }
});


// Restore ServiceSubCategory that was marked for deletion
export const restoreSubCategory = asyncHandler(async (req, res, next) => {
    const subCategoryId = req.params.id;

    // Find subcategory even if soft-deleted
    const subcategory = await ServiceSubCategory.findOne({ _id: subCategoryId, includeDeleted: true });

    if (!subcategory) {
        throw new HTTP404Error('ServiceSubCategory not found or not marked for deletion');
    }

    if (!subcategory.markedForDeletion) {
        return res.status(400).json({
            success: false,
            message: 'ServiceSubCategory is not marked for deletion'
        });
    }

    // Restore the subcategory
    subcategory.markedForDeletion = false;
    subcategory.deletionDate = null;
    subcategory.status = 'active';
    await subcategory.save();

    res.status(200).json({
        success: true,
        message: 'ServiceSubCategory restored successfully',
        data: mapIds(subcategory),
    });
});