import asyncHandler from "express-async-handler";
import {
    getVendorPayablesService,
    getVendorPayableByIdService,
    getVendorPayablesByVendorIdService,
    getVendorPayablesByOrderIdService,
    settleVendorPayableService
} from "../services/order/vendorPayable.order.js";
import { mapIds } from "../utils/mapIds.js";
import { User } from "../model/user.js";
import { HTTP403Error } from "../errors/httpErrors.js";

/**
 * Get all vendor payables (Admin only or with filters)
 */
export const getVendorPayables = asyncHandler(async (req, res) => {
    const { page, limit, status, vendorId, orderId } = req.query;

    const result = await getVendorPayablesService({
        page: page ? parseInt(page, 10) : 1,
        limit: limit ? parseInt(limit, 10) : 10,
        status,
        vendorId,
        orderId
    });

    res.json({
        success: true,
        message: "Vendor payables fetched successfully.",
        data: mapIds(result.data),
        pagination: result.pagination
    });
});

/**
 * Get vendor payable by ID
 */
export const getVendorPayableById = asyncHandler(async (req, res) => {
    const { payableId } = req.params;
    const result = await getVendorPayableByIdService(payableId);

    res.json({
        success: true,
        message: "Vendor payable record fetched successfully.",
        data: mapIds(result)
    });
});

/**
 * Get vendor payables for a specific vendor
 */
export const getVendorPayablesByVendor = asyncHandler(async (req, res) => {
    const { vendorId } = req.params;
    const { page, limit } = req.query;

    const result = await getVendorPayablesByVendorIdService(
        vendorId,
        page ? parseInt(page, 10) : 1,
        limit ? parseInt(limit, 10) : 10
    );

    res.json({
        success: true,
        message: "Vendor payables for vendor fetched successfully.",
        data: mapIds(result.data),
        pagination: result.pagination
    });
});

/**
 * Get vendor payables for a specific order
 */
export const getVendorPayablesByOrder = asyncHandler(async (req, res) => {
    const { orderId } = req.params;
    const result = await getVendorPayablesByOrderIdService(orderId);

    res.json({
        success: true,
        message: "Vendor payables for order fetched successfully.",
        data: mapIds(result)
    });
});

/**
 * Settle a vendor payable (Admin only)
 */
export const settleVendorPayable = asyncHandler(async (req, res) => {
    const { payableId } = req.params;
    const { amount, payoutMethod, payoutReference, notes } = req.body;

    // Admin Check
    const user = await User.findById(req.userId);
    if (user.role !== 'admin' && user.role !== 'super_admin') {
        throw new HTTP403Error("Access denied. Admin or Super Admin role required.");
    }

    const result = await settleVendorPayableService({
        payableId,
        amount,
        payoutMethod,
        payoutReference,
        adminId: req.userId,
        notes
    });

    res.json({
        success: true,
        message: "Vendor payable settled successfully.",
        data: result
    });
});
