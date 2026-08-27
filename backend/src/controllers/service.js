
import asyncHandler from "express-async-handler";
import { createServiceService, updateServiceService, getAllServicesService, getServiceByIdService, deleteServiceService, restoreServiceService } from "../services/service.js";
import { HTTP404Error } from "../errors/httpErrors.js";
import { mapIds } from "../utils/mapIds.js";


export const getServices = asyncHandler(async (req, res) => {
    const {
        page = 1,
        size = 10,
        searchTerm = '',
        sortField = 'serviceCategoryId',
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
    } = req.query;

    const { services, totalRecords, activeRecords, inactiveRecords, totalRecordsForCurrentFilter } = await getAllServices({
        page: Number.parseInt(page),
        size: Number.parseInt(size),
        searchTerm,
        sortField,
        sortOrder,
        serviceCategoryId,
        serviceSubCategoryId,
        vendorId,
        status,
        minPrice,
        minRating,
        maxPrice,
        pricingUnit,
        isFeatured,
        deleted
    });

    res.json({
        success: true,
        message: 'Services retrieved successfully.',
        data: {
            services: mapIds(services),
            pagination: {
                page: Number.parseInt(page), size: Number.parseInt(size), totalRecords,
                activeRecords,
                inactiveRecords,
                totalRecordsForCurrentFilter
            }
        }
    });
});

export const getServiceById = asyncHandler(async (req, res) => {
    const service = await getServiceById(req.params.id);
    res.json({ success: true, message: 'Service retrieved successfully.', data: mapIds(service) });
});


export const createService = asyncHandler(async (req, res) => {
    const data = await createService(req.body);
    res.json({ success: true, message: 'Service created successfully.', data: mapIds(data) });
});

export const updateService = asyncHandler(async (req, res) => {
    const updatedData = await updateService(req.params.id, req.body);
    res.json({ success: true, message: 'Service updated successfully.', data: mapIds(updatedData) });
});

export const deleteService = asyncHandler(async (req, res) => {
    await deleteService(req.params.id, req.query.type || 'soft');
    res.json({ success: true, message: 'Service deleted successfully.' });
});

export const restoreService = asyncHandler(async (req, res) => {
    const service = await restoreService(req.params.id);
    res.json({
        success: true,
        message: 'Service restored successfully.',
        data: mapIds(service)
    });
});
