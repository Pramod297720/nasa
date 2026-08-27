import mongoose from 'mongoose';
import { ServiceCategory } from '../model/serviceCategory.js';
import { ServiceSubCategory } from '../model/serviceSubCategory.js';
import { HTTP404Error, HTTP422Error } from '../errors/httpErrors.js';
import { createServiceCategorySchema, updateServiceCategorySchema } from '../validators/serviceCategorySchema.js';
import { copyFileInCloudinary, deleteFileFromCloudinary } from './cloudinary.js';

// Get all service categories with filtering, sorting, and pagination
export const getAllServiceCategoriesService = async ({
    page = 1,
    size = 10,
    searchTerm = '',
    sortField = 'name',
    sortOrder = 'desc',
    status = 'active',
    deleted = 'false',
}) => {
    const match = {};
    if (searchTerm) {
        match.name = { $regex: searchTerm, $options: 'i' };
    }
    if (status && status !== 'all') {
        match.status = status;
    }

    // Deleted filter
    if (deleted === 'true') {
        // Show only deleted items
        match.markedForDeletion = true;
        match.status = 'inactive';
    } else {
        // Normal query - soft delete plugin will handle filtering
    }

    const sort = { [sortField]: sortOrder === 'asc' ? 1 : -1 };
    const skip = (page - 1) * size;
    const limit = Number.parseInt(size, 10);

    // Use find instead of aggregate to work with soft-delete plugin
    let query = ServiceCategory.find(match)
        .sort(sort)
        .skip(skip)
        .limit(limit);

    // If showing deleted, need to include deleted items
    if (deleted === 'true') {
        query = ServiceCategory.find({ ...match, includeDeleted: true })
            .sort(sort)
            .skip(skip)
            .limit(limit);
    }

    const serviceCategories = await query.lean({ virtuals: true });


    const totalRecordsForCurrentFilter = await ServiceCategory.countDocuments(match);
    const totalRecords = await ServiceCategory.countDocuments({
        status: { $in: ["active", "inactive"] }
    });
    const activeRecords = await ServiceCategory.countDocuments({ status: 'active' });

    const inactiveRecords = await ServiceCategory.countDocuments({ status: 'inactive' });

    return { serviceCategories, totalRecords, activeRecords, inactiveRecords, totalRecordsForCurrentFilter };
};

// Get service category by ID
export const getServiceCategoryByIdService = async (id) => {
    const serviceCategory = await ServiceCategory.findById(id);
    if (!serviceCategory) throw new HTTP404Error('Service Category not found');
    return serviceCategory;
};

// Create service category
export const createServiceCategoryService = async (reqBody) => {
    const parsed = createServiceCategorySchema.safeParse(reqBody);
    if (!parsed.success) {
        throw new HTTP422Error(parsed.error.errors.map(e => e.message).join(', '));
    }
    const data = parsed.data;
    const { name, image, status } = data;
    let movedImage = null;
    try {
        if (image) {
            const copyResult = await copyFileInCloudinary({
                fileUrl: image.url,
                publicId: image.publicId,
                resourceType: image.resourceType,
                targetFolderPath: 'serviceCategories',
            });
            movedImage = {
                url: copyResult.fileUrl,
                publicId: copyResult.publicId,
                resourceType: copyResult.resourceType || 'image',
                altText: image.altText || name,
            };
        }
        const newServiceCategory = new ServiceCategory({
            name: name,
            image: movedImage,
            status: status || 'active',
        });
        await newServiceCategory.save();
        return newServiceCategory;
    } catch (error) {
        if (movedImage) {
            await deleteFileFromCloudinary(
                movedImage.publicId,
                movedImage.resourceType || 'image'
            );
        }
        throw error;
    }
};

// Update service category
export const updateServiceCategoryService = async (id, reqBody) => {
    const parsed = updateServiceCategorySchema.safeParse(reqBody);
    if (!parsed.success) {
        throw new HTTP422Error(parsed.error.errors.map(e => e.message + ` at ${e.path.join('.')}`).join(', '));
    }
    const data = parsed.data;
    const { name, image, status } = data;
    const serviceCategory = await ServiceCategory.findById(id);
    if (!serviceCategory) throw new HTTP404Error('Service Category not found');
    let movedImage = null;
    let oldImage = null;
    try {
        if (image && image.publicId !== serviceCategory.image?.publicId) {
            const copyResult = await copyFileInCloudinary({
                fileUrl: image.url,
                publicId: image.publicId,
                resourceType: image.resourceType,
                targetFolderPath: 'serviceCategories',
            });
            oldImage = serviceCategory.image;
            movedImage = {
                url: copyResult.fileUrl,
                publicId: copyResult.publicId,
                resourceType: copyResult.resourceType || 'image',
                altText: image.altText || name,
            };
        }
        const updatedServiceCategory = await ServiceCategory.findByIdAndUpdate(id, {
            name: name,
            image: movedImage || serviceCategory.image,
            status: status || serviceCategory.status,
        }, { new: true, runValidators: true });
        if (!updatedServiceCategory) throw new HTTP404Error('Service Category not found');
        if (oldImage?.publicId) {
            await deleteFileFromCloudinary(oldImage.publicId, oldImage.resourceType || 'image');
        }
        return updatedServiceCategory;
    } catch (error) {
        if (movedImage?.publicId) {
            await deleteFileFromCloudinary(movedImage.publicId, movedImage.resourceType || 'image');
        }
        throw error;
    }
};

// Delete service category (mark for deletion)
export const deleteServiceCategoryService = async (id) => {
    // Validate ID
    if (!mongoose.Types.ObjectId.isValid(id)) {
        throw new HTTP422Error('Invalid service category ID');
    }
    const oid = mongoose.Types.ObjectId.createFromHexString(id);

    const session = await ServiceCategory.startSession();
    session.startTransaction();

    try {
        // Find service category even if already marked for deletion (idempotent)
        const serviceCategory = await ServiceCategory.findOne({
            _id: oid,
            includeDeleted: true
        }).session(session);

        if (!serviceCategory) {
            throw new HTTP404Error('Service Category not found');
        }

        // Mark for deletion
        serviceCategory.status = 'inactive';
        serviceCategory.markedForDeletion = true;
        serviceCategory.deletionDate = new Date();
        await serviceCategory.save({ session });

        // Mark all related service subcategories for deletion
        await ServiceSubCategory.updateMany(
            { serviceCategory: oid },
            {
                status: 'inactive',
                markedForDeletion: true,
                deletionDate: new Date()
            },
            { session }
        );

        await session.commitTransaction();
        return serviceCategory;
    } catch (error) {
        if (session.inTransaction()) {
            await session.abortTransaction();
        }
        throw error;
    } finally {
        session.endSession();
    }
};

// Restore service category
export const restoreServiceCategoryService = async (id) => {
    if (!mongoose.Types.ObjectId.isValid(id)) {
        throw new HTTP422Error('Invalid service category ID');
    }
    const oid = mongoose.Types.ObjectId.createFromHexString(id);

    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        // Find service category even if soft-deleted
        const serviceCategory = await ServiceCategory.findOne({
            _id: oid,
            includeDeleted: true
        }).session(session);

        if (!serviceCategory) {
            throw new HTTP404Error('Service category not found');
        }

        if (!serviceCategory.markedForDeletion) {
            throw new HTTP422Error('Service category is not marked for deletion');
        }

        // Restore the service category
        serviceCategory.status = 'active';
        serviceCategory.markedForDeletion = false;
        serviceCategory.deletionDate = null;
        await serviceCategory.save({ session });

        // Restore all related service subcategories
        await ServiceSubCategory.updateMany(
            {
                serviceCategory: oid,
                markedForDeletion: true
            },
            {
                status: 'active',
                markedForDeletion: false,
                deletionDate: null
            },
            { session }
        );

        await session.commitTransaction();
        return serviceCategory;
    } catch (error) {
        if (session.inTransaction()) {
            await session.abortTransaction();
        }
        throw new Error(`Service category restoration failed: ${error.message}`);
    } finally {
        session.endSession();
    }
};
