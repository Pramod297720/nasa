import mongoose from 'mongoose';
import { Service } from '../model/service.js';
import { ServiceCategory } from '../model/serviceCategory.js';
import { ServiceSubCategory } from '../model/serviceSubCategory.js';
import { Vendor } from '../model/vendor.js';
import { HTTP404Error, HTTP422Error } from '../errors/httpErrors.js';
import { createServiceSchema, updateServiceSchema } from '../validators/serviceSchema.js';
import { copyFileInCloudinary, deleteFileFromCloudinary } from './cloudinary.js';

// Get all services with filtering, sorting, and pagination
const parseIds = (value) =>
    typeof value === 'string'
        ? value.split(',').map((id) => new mongoose.Types.ObjectId(id.trim()))
        : Array.isArray(value)
            ? value.map((id) =>
                typeof id === 'string' ? new mongoose.Types.ObjectId(id.trim()) : id
            )
            : [];

export const getAllServicesService = async ({
    page = 1,
    size = 10,
    searchTerm = '',
    sortField = 'serviceCategory',
    sortOrder = 'asc',
    serviceCategoryId,
    serviceSubCategoryId,
    vendorId,
    status,
    minPrice,
    minRating,
    maxPrice,
    pricingUnit,
    isFeatured,
    deleted = "false"
}) => {
    const filter = {};
    if (searchTerm) {
        filter.name = { $regex: searchTerm, $options: 'i' };
    }
    // Parse IDs
    // Only parse and add filters if the IDs are valid
    if (serviceCategoryId && serviceCategoryId.trim() !== '') {
        const parsedServiceCategoryIds = parseIds(serviceCategoryId);
        if (parsedServiceCategoryIds.length > 0) {
            filter.serviceCategory = { $in: parsedServiceCategoryIds };
        }
    }

    if (serviceSubCategoryId && serviceSubCategoryId.trim() !== '') {
        const parsedServiceSubCategoryIds = parseIds(serviceSubCategoryId);
        if (parsedServiceSubCategoryIds.length > 0) {
            filter.serviceSubCategory = { $in: parsedServiceSubCategoryIds };
        }
    }

    if (vendorId && vendorId.trim() !== '') {
        try {
            const parsedVendorIds = parseIds(vendorId);
            if (parsedVendorIds.length > 0) {
                filter.vendor = { $in: parsedVendorIds };
            }
        } catch (error) {
            // If vendor ID is invalid, don't filter by vendor
            console.warn('Invalid vendor ID provided:', vendorId);
        }
    }

    if (status && status !== 'all') {
        filter.status = status;
    }

    // Deleted filter - exactly like brands
    if (deleted === "true") {
        // Show only deleted
        filter.markedForDeletion = true;
        filter.includeDeleted = true;
        filter.status = 'inactive';
    }

    if (minPrice || maxPrice) {
        filter.price = {};
        if (minPrice) filter.price.$gte = Number.parseFloat(minPrice);
        if (maxPrice) filter.price.$lte = Number.parseFloat(maxPrice);
        if (Object.keys(filter.price).length === 0) delete filter.price;
    }
    if (minRating) {
        filter['rating.averageRating'] = { $gte: Number.parseFloat(minRating) };
    }
    if (isFeatured === 'true') filter.isFeatured = true;
    if (pricingUnit) filter.pricingUnit = pricingUnit;

    const sortFieldMap = {
        serviceCategoryId: 'serviceCategory',
        serviceSubCategoryId: 'serviceSubCategory',
        vendorId: 'vendor',
        price: 'price'
    };
    const actualSortField = sortFieldMap[sortField] || sortField;
    const sort = { [actualSortField]: sortOrder === 'asc' ? 1 : -1 };
    const skip = (page - 1) * size;
    const limit = parseInt(size, 10);

    // Aggregation Pipeline
    const pipeline = [];

    // Add the main filter - the plugin will handle soft delete filtering automatically
    if (Object.keys(filter).length > 0) {
        pipeline.push({ $match: filter });
    }

    const includeDeleted = filter.includeDeleted;

    // For deleted items, skip complex lookups to avoid performance issues
    if (includeDeleted) {
        pipeline.push(
            { $sort: sort },
            { $skip: skip },
            { $limit: limit }
        );
    } else {
        // For active items, include all lookups
        pipeline.push(
            { $sort: sort },
            { $skip: skip },
            { $limit: limit },
            {
                $lookup: {
                    from: 'vendors',
                    localField: 'vendor',
                    foreignField: '_id',
                    as: 'vendor',
                },
            },
            { $unwind: { path: '$vendor', preserveNullAndEmptyArrays: true } },
            {
                $lookup: {
                    from: 'service_categories',
                    localField: 'serviceCategory',
                    foreignField: '_id',
                    as: 'serviceCategory',
                },
            },
            { $unwind: { path: '$serviceCategory', preserveNullAndEmptyArrays: true } },
            {
                $lookup: {
                    from: 'service_subcategories',
                    localField: 'serviceSubCategory',
                    foreignField: '_id',
                    as: 'serviceSubCategory',
                },
            },
            { $unwind: { path: '$serviceSubCategory', preserveNullAndEmptyArrays: true } }
        );
    }
    const services = await Service.aggregate(pipeline);

    // Count pipeline - the plugin will handle soft delete filtering automatically
    const totalPipeline = [];

    // Add the main filter for counting - plugin will process includeDeleted flag
    if (Object.keys(filter).length > 0) {
        totalPipeline.push({ $match: filter });
    }

    totalPipeline.push({ $count: 'total' });

    // Count queries with proper vendor filtering
    const countFilter = { ...filter };

    // For total records, only count active/inactive services
    const totalRecordsFilter = {
        status: { $in: ["active", "inactive"] }
    };

    // If vendorId is provided and valid, add it to the count filters
    if (vendorId && vendorId.trim() !== '') {
        try {
            const parsedVendorIds = parseIds(vendorId);
            if (parsedVendorIds.length > 0) {
                countFilter.vendor = { $in: parsedVendorIds };
                totalRecordsFilter.vendor = { $in: parsedVendorIds };
            }
        } catch (error) {
            console.warn('Invalid vendor ID in count query:', vendorId);
        }
    }

    const [
        totalRecordsForCurrentFilter,
        totalRecords,
        activeRecords,
        inactiveRecords
    ] = await Promise.all([
        Service.countDocuments(countFilter),
        Service.countDocuments(totalRecordsFilter),
        Service.countDocuments({ ...totalRecordsFilter, status: 'active' }),
        Service.countDocuments({ ...totalRecordsFilter, status: 'inactive' })
    ]);
    return { services, totalRecords, activeRecords, inactiveRecords, totalRecordsForCurrentFilter };
};

// Get service by ID (with population)
export const getServiceByIdService = async (id) => {
    // Handle case where the path is 'categories' instead of a valid ID
    if (id === 'categories') {
        throw new HTTP404Error('Service not found.');
    }

    try {
        const service = await Service.findOne({
            _id: id,
            includeDeleted: true
        })
            .populate('vendor')
            .populate('serviceCategory')
            .populate('serviceSubCategory')
            .lean();

        if (!service) {
            throw new HTTP404Error('Service not found.');
        }

        return service;
    } catch (error) {
        if (error.name === 'CastError') {
            throw new HTTP404Error('Invalid service ID format.');
        }
        throw error;
    }
};

// Helper to generate a unique slug for services
const generateUniqueSlug = async (name, Model) => {
    const baseSlug = name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    let slug = baseSlug;
    let suffix = 1;
    while (true) {
        const existing = await Model.findOne({ slug });
        if (!existing) return slug;
        slug = `${baseSlug}-${suffix++}`;
    }
};

// Helper to process medias (move from temp to services folder in Cloudinary)
const processMedias = async (medias = [], movedMedias = []) => {
    const processed = [];
    for (const media of medias) {
        if (media.url && media.publicId && media.publicId.startsWith('temp/')) {
            const moved = await copyFileInCloudinary({
                fileUrl: media.url,
                publicId: media.publicId,
                resourceType: media.resourceType || 'image',
                targetFolderPath: 'services',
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
const processThumbnail = async (thumbnail, movedMedias = []) => {
    if (!thumbnail?.publicId) return thumbnail;
    if (thumbnail.publicId.startsWith('temp/')) {
        const moved = await copyFileInCloudinary({
            fileUrl: thumbnail.url,
            publicId: thumbnail.publicId,
            resourceType: thumbnail.resourceType || 'image',
            targetFolderPath: 'services',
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
const cleanupMovedMedias = async (movedMedias) => {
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

export const createServiceService = async (reqBody) => {
    // 1. Validate input
    const parsed = createServiceSchema.safeParse(reqBody);
    if (!parsed.success) {
        throw new HTTP422Error(parsed.error.errors.map(e => e.path.join('.')).join(', '));
    }
    const data = parsed.data;

    // 2. Ensure unique slug
    const slug = await generateUniqueSlug(data.name, Service);
    if (!slug) throw new HTTP422Error('Failed to generate unique slug.');

    // 3. Validate reference object IDs and statuses
    const vendor = await Vendor.findById(data.vendor);
    if (!vendor) throw new HTTP422Error('Vendor not found');
    const serviceCategory = await ServiceCategory.findById(data.serviceCategory);
    if (!serviceCategory) throw new HTTP422Error('Service Category not found');
    let serviceSubCategory = null;
    if (data.serviceSubCategory) {
        serviceSubCategory = await ServiceSubCategory.findById(data.serviceSubCategory);
        if (!serviceSubCategory) throw new HTTP422Error('Service SubCategory not found');
    }

    const session = await mongoose.startSession();
    session.startTransaction();
    const movedMedias = [];

    try {
        // 4. Process top-level media fields
        const medias = await processMedias(data.medias || [], movedMedias);
        const thumbnailImage = await processThumbnail(data.thumbnailImage, movedMedias);

        // 5. Build service data
        let serviceData = {
            ...data,
            slug,
            medias,
            thumbnailImage,
        };

        const service = new Service(serviceData);
        await service.save({ session });

        await session.commitTransaction();
        return service;
    } catch (error) {
        await session.abortTransaction();
        await cleanupMovedMedias(movedMedias);
        throw new Error(`Service creation failed: ${error.message}`);
    } finally {
        session.endSession();
    }
};

export const updateServiceService = async (reqId, reqBody) => {
    const parsed = updateServiceSchema.safeParse(reqBody);
    if (!parsed.success) {
        throw new HTTP422Error(parsed.error.errors.map(e => e.message).join(', '));
    }
    const data = parsed.data;
    const serviceId = reqId;

    const existingService = await Service.findById(serviceId);
    if (!existingService) throw new HTTP422Error('Service not found');

    let slug = existingService.slug;
    if (data.name && data.name !== existingService.name) {
        slug = await generateUniqueSlug(data.name, Service);
    }

    // Validate references
    if (data.vendor && data.vendor.toString() !== existingService.vendor.toString()) {
        const vendor = await Vendor.findById(data.vendor);
        if (!vendor) throw new HTTP422Error('Vendor not found');
    }
    if (data.serviceCategory && data.serviceCategory.toString() !== existingService.serviceCategory.toString()) {
        const serviceCategory = await ServiceCategory.findById(data.serviceCategory);
        if (!serviceCategory) throw new HTTP422Error('Service Category not found');
    }
    if (data.serviceSubCategory && (!existingService.serviceSubCategory || data.serviceSubCategory.toString() !== existingService.serviceSubCategory.toString())) {
        const ServiceSubCategory = require('../model/serviceSubCategory');
        const serviceSubCategory = await ServiceSubCategory.findById(data.serviceSubCategory);
        if (!serviceSubCategory) throw new HTTP422Error('Service SubCategory not found');
    }

    const session = await mongoose.startSession();
    session.startTransaction();
    const movedMedias = [];

    try {
        const medias = await processMedias(data.medias || [], movedMedias);
        const thumbnailImage = await processThumbnail(data.thumbnailImage, movedMedias);

        let updatedServiceData = {
            ...data,
            slug,
            medias,
            thumbnailImage,
        };

        const updatedService = await Service.findByIdAndUpdate(
            serviceId,
            { $set: updatedServiceData },
            { new: true, session }
        );

        await session.commitTransaction();
        return updatedService;
    } catch (error) {
        await session.abortTransaction();
        await cleanupMovedMedias(movedMedias);
        throw new Error(`Service update failed: ${error.message}`);
    } finally {
        session.endSession();
    }
};

export const deleteServiceService = async (id, type) => {
    if (!mongoose.Types.ObjectId.isValid(id)) {
        throw new HTTP422Error('Invalid service ID.');
    }

    const service = await Service.findById(id);
    if (!service) {
        throw new HTTP404Error('Service not found.');
    }

    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        if (type === 'hard') {
            // Delete medias from Cloudinary
            if (service.medias && service.medias.length > 0) {
                for (const media of service.medias) {
                    if (media.publicId) {
                        await deleteFileFromCloudinary(media.publicId, media.resourceType || 'image');
                    }
                    if (media.thumbnail?.publicId) {
                        await deleteFileFromCloudinary(media.thumbnail.publicId, media.thumbnail.resourceType || 'image');
                    }
                }
            }
            if (service.thumbnailImage?.publicId) {
                await deleteFileFromCloudinary(service.thumbnailImage.publicId, service.thumbnailImage.resourceType || 'image');
            }
            await Service.findByIdAndDelete(id, { session });
        } else if (type === 'soft') {
            // Soft delete: only mark for deletion, keep images as they are
            service.status = 'inactive';
            service.markedForDeletion = true;
            service.deletionDate = new Date();
            await service.save({ session });
        } else {
            throw new HTTP422Error('Invalid delete type. Use "soft" or "hard".');
        }
        await session.commitTransaction();
        return {
            success: true,
            message: `Service ${type === 'soft' ? 'soft deleted' : 'hard deleted'} successfully.`,
            type: type
        };
    } catch (error) {
        await session.abortTransaction();
        throw new Error(`Service deletion failed: ${error.message}`);
    } finally {
        session.endSession();
    }
};

export const restoreServiceService = async (id) => {
    if (!mongoose.Types.ObjectId.isValid(id)) {
        throw new HTTP422Error('Invalid service ID.');
    }

    // Find service even if soft-deleted - use includeDeleted to bypass plugin
    const service = await Service.findOne({
        _id: id,
        markedForDeletion: true,
        includeDeleted: true
    });
    if (!service) {
        throw new HTTP404Error('Service not found or not marked for deletion');
    }

    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        service.status = 'active';
        service.markedForDeletion = false;
        service.deletionDate = null;
        await service.save({ session });

        await session.commitTransaction();
        return service;
    } catch (error) {
        await session.abortTransaction();
        throw new Error(`Service restoration failed: ${error.message}`);
    } finally {
        session.endSession();
    }
};
