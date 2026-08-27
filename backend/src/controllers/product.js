
import asyncHandler from "express-async-handler";
import { getAllProductsService, getProductByIdService, getProductBySlugService, createProductService, updateProductService, deleteProductService, restoreProductService, } from "../services/product.js";
import { mapIds } from "../utils/mapIds.js";
import { userActivityWrapper } from "../utils/userActivityLogWrapper.js";
import { USER_ACTIVITY_LOG_TAGS } from "../utils/constants.js";

export const getProducts = asyncHandler(async (req, res) => {
    const {
        page = 1,
        size = 10,
        searchTerm = '',
        sortField = 'subCategoryId',
        sortOrder = 'asc',
        subCategoryId,
        brandId,
        categoryId,
        vendorId,
        status,
        condition,
        minPrice,
        minRating,
        maxPrice,
        isFeatured,
        deleted = "false"
    } = req.query;

    const { products, totalRecords, activeRecords, inactiveRecords, totalRecordsForCurrentFilter } = await getAllProductsService({
        page: Number.parseInt(page),
        size: Number.parseInt(size),
        searchTerm,
        sortField,
        sortOrder,
        subCategoryId,
        categoryId,
        brandId,
        vendorId,
        status,
        minPrice,
        minRating,
        maxPrice,
        condition,
        isFeatured,
        deleted
    });


    res.json({
        success: true,
        message: 'Products retrieved successfully.',
        data: {
            products: mapIds(products),
            pagination: { page: parseInt(page), size: parseInt(size), totalRecords, activeRecords, inactiveRecords, totalRecordsForCurrentFilter }
        }
    });
});

export const getProductById = asyncHandler(async (req, res) => {
    const product = await getProductByIdService(req.params.id);
    res.json({ success: true, message: 'Product retrieved successfully.', data: mapIds(product) });
});


export const getProductBySlug = asyncHandler(async (req, res) => {
    const product = await getProductBySlugService(req.params.slug);
    res.json({ success: true, message: 'Product retrieved successfully.', data: mapIds(product) });
});

export const createProduct = asyncHandler(async (req, res) => {
    const data = await createProductService(req.body);
    res.json({ success: true, message: 'Product created successfully.', data: mapIds(data) });
});


export const updateProduct = userActivityWrapper(async (req, res) => {
    const updatedData = await updateProductService(req.params.id, req.body);
    res.json({ success: true, message: 'Product updated successfully.', data: mapIds(updatedData) });
    return updatedData;
}, {
    tags: USER_ACTIVITY_LOG_TAGS.PRODUCT_UPDATE,
    getOldData: async (req) => {
        return await getProductByIdService(req.params.id);
    }
});

export const deleteProduct = asyncHandler(async (req, res) => {
    await deleteProductService(req.params.id);
    res.json({ success: true, message: 'Product deleted successfully.' });
});

export const restoreProduct = asyncHandler(async (req, res) => {
    const product = await restoreProductService(req.params.id);
    res.json({
        success: true,
        message: 'Product restored successfully.',
        data: mapIds(product)
    });
});
