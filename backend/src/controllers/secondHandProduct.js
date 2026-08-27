
import asyncHandler from "express-async-handler";
import { createProductService, updateProductService, deleteProductService, getAllProductsService, getProductByIdService, restoreProductService } from "../services/secondHandProduct.js";
import { mapIds } from "../utils/mapIds.js";

export const getSecondHandProducts = asyncHandler(async (req, res) => {
    const {
        page = 1,
        size = 10,
        searchTerm = '',
        sortField = 'createdAt',
        sortOrder = 'desc',
        subCategoryId,
        brandId,
        categoryId,
        status,
        condition,
        minPrice,
        minRating,
        maxPrice,
        isFeatured,
        userId,
        deleted
    } = req.query;

    const { products, totalRecords, activeRecords, inactiveRecords, totalRecordsForCurrentFilter } = await getAllProducts({
        page: Number.parseInt(page),
        size: Number.parseInt(size),
        searchTerm,
        sortField,
        sortOrder,
        subCategoryId,
        categoryId,
        brandId,
        status,
        minPrice,
        minRating,
        maxPrice,
        userId,
        condition,
        isFeatured,
        deleted
    });

    res.json({
        success: true,
        message: 'Second-hand products retrieved successfully.',
        data: {
            products: mapIds(products),
            pagination: {
                page: Number.parseInt(page),
                size: Number.parseInt(size),
                totalRecords,
                activeRecords,
                inactiveRecords,
                totalRecordsForCurrentFilter
            }
        }
    });
});


export const getSecondHandProductById = asyncHandler(async (req, res) => {
    const product = await getProductById(req.params.id);
    res.json({
        success: true,
        message: 'Second-hand product retrieved successfully.',
        data: mapIds(product)
    });
});


export const createSecondHandProduct = asyncHandler(async (req, res) => {
    const data = await createProduct({
        ...req.body,
        user: req.body.userId || req.userId
    });

    res.json({
        success: true,
        message: 'Second-hand product created successfully.',
        data: mapIds(data)
    });
});


export const updateSecondHandProduct = asyncHandler(async (req, res) => {
    const updatedData = await updateProduct(
        req.params.id,
        req.body
    );

    res.json({
        success: true,
        message: 'Second-hand product updated successfully.',
        data: mapIds(updatedData)
    });
});


export const deleteSecondHandProduct = asyncHandler(async (req, res) => {
    await deleteProduct(req.params.id);

    res.json({
        success: true,
        message: 'Second-hand product deleted successfully.'
    });
});

export const restoreSecondHandProduct = asyncHandler(async (req, res) => {
    const product = await restoreProduct(req.params.id);

    res.json({
        success: true,
        message: 'Second-hand product restored successfully.',
        data: mapIds(product)
    });
});
