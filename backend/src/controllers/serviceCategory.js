
import asyncHandler from "express-async-handler";
import { createServiceCategoryService, updateServiceCategoryService, deleteServiceCategoryService, restoreServiceCategoryService, getAllServiceCategoriesService, getServiceCategoryByIdService } from "../services/serviceCategory.js";
import { ServiceCategory } from "../model/serviceCategory.js";
import { ServiceSubCategory } from "../model/serviceSubCategory.js";
import { mapIds } from "../utils/mapIds.js";
import { HTTP404Error } from "../errors/httpErrors.js";

export const getServiceCategories = asyncHandler(async (req, res) => {
    const {
        page = 1,
        size = 10,
        searchTerm = '',
        sortField = 'name',
        sortOrder = 'desc',
        status = 'active',
        deleted = 'false',
    } = req.query;

    const { serviceCategories, totalRecords, activeRecords, inactiveRecords, totalRecordsForCurrentFilter } = await getAllServiceCategoriesService({
        page: Number.parseInt(page),
        size: Number.parseInt(size),
        searchTerm,
        sortField,
        sortOrder,
        status,
        deleted
    });

    res.json({
        success: true,
        message: 'Service Categories fetched successfully',
        data: mapIds(serviceCategories),
        pagination: {
            totalRecords, activeRecords, inactiveRecords, totalRecordsForCurrentFilter,

            page: Number.parseInt(page),
            size: Number.parseInt(size),
            totalPages: Math.ceil(totalRecords / Number.parseInt(size)),
        },
    });
});
export const getServiceCategoryById = asyncHandler(async (req, res) => {
    const serviceCategory = await getServiceCategoryByIdService(req.params.id);
    res.json({ success: true, message: 'Service Category retrieved successfully.', data: mapIds(serviceCategory) });
});
export const createServiceCategory = asyncHandler(async (req, res) => {
    const data = await createServiceCategoryService(req.body);
    res.status(201).json({ success: true, message: 'Service Category created successfully.', data: mapIds(data) });
});
export const updateServiceCategory = asyncHandler(async (req, res) => {
    const updatedData = await updateServiceCategoryService(req.params.id, req.body);
    res.json({ success: true, message: 'Service Category updated successfully.', data: mapIds(updatedData) });
});
export const deleteServiceCategory = asyncHandler(async (req, res) => {
    await deleteServiceCategoryService(req.params.id);
    res.json({ success: true, message: 'Service Category deleted successfully.' });
});

export const restoreServiceCategory = asyncHandler(async (req, res) => {
    const serviceCategory = await restoreServiceCategoryService(req.params.id);
    res.json({
        success: true,
        message: 'Service Category restored successfully.',
        data: mapIds(serviceCategory)
    });
});
export const getServiceSubcategoriesByCategoryId = asyncHandler(async (req, res, next) => {
    const serviceCategoryId = req.params.id;
    try {
        const serviceCategory = await ServiceCategory.findById(serviceCategoryId).lean();
        if (!serviceCategory) {
            throw new HTTP404Error('Service Category not found');
        }
        const serviceSubcategories = await ServiceSubCategory.find({ serviceCategory: serviceCategoryId }).lean();
        res.status(200).json({
            success: true,
            message: 'Service Subcategories fetched successfully',
            data: mapIds(serviceSubcategories)
        });
    }
    catch (error) {
        console.error("Error fetching service subcategories:", error);
        next(error);
    }
});

