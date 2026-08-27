import mongoose from "mongoose";
import { VendorPayable } from "../../model/vendorPayable.js";
import { VendorOrderPaymentSettlement } from "../../model/vendorOrderPaymentSettlement.js";
import { HTTP400Error, HTTP404Error } from "../../errors/httpErrors.js";
import { mapIds } from "../../utils/mapIds.js";

/**
 * Create a vendor payable record
 * Commonly called when an order item is delivered
 */
export const createVendorPayableService = async (data, session = null) => {
    try {
        const payable = await VendorPayable.create([
            {
                vendor: data.vendor,
                vendorOrder: data.vendorOrder,
                order: data.order,
                orderItem: data.orderItem,

                grossAmount: data.grossAmount,
                commissionAmount: data.commissionAmount || 0,
                logisticsCost: data.logisticsCost || 0,
                refundAmount: data.refundAmount || 0,

                netPayableAmount: data.netPayableAmount,
                remainingAmount: data.netPayableAmount,

                eligibleForSettlement: false,
            },
        ], { session });

        return payable[0];
    } catch (error) {
        console.error("Error creating vendor payable:", error);
        throw error;
    }
};

/**
 * Get a vendor payable record by its ID
 */
export const getVendorPayableByIdService = async (payableId) => {
    try {
        const payable = await VendorPayable.findById(payableId).populate(
            "vendor vendorOrder order settlements"
        );

        if (!payable) {
            throw new HTTP404Error("Vendor payable record not found");
        }

        return payable;
    } catch (error) {
        console.error(`Error fetching vendor payable ${payableId}:`, error);
        throw error;
    }
};

/**
 * Get vendor payable records with pagination and filters
 */
export const getVendorPayablesService = async ({
    page = 1,
    limit = 10,
    status,
    vendorId,
    orderId,
}) => {
    try {
        const query = {};

        if (status) query.payableStatus = status;
        if (vendorId) query.vendor = vendorId;
        if (orderId) query.order = orderId;

        const skip = (page - 1) * limit;

        const [data, total] = await Promise.all([
            VendorPayable.find(query)
                .populate("vendor vendorOrder order")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit),
            VendorPayable.countDocuments(query),
        ]);

        return {
            data,
            pagination: {
                total,
                page: Number(page),
                limit: Number(limit),
                pages: Math.ceil(total / limit),
            },
        };
    } catch (error) {
        console.error("Error fetching all vendor payables:", error);
        throw error;
    }
};

/**
 * Get vendor payable records by status
 */
export const getVendorPayablesByStatusService = async (status, page = 1, limit = 10) => {
    return getVendorPayablesService({
        status,
        page,
        limit,
    });
};

/**
 * Get vendor payable records by vendor ID
 */
export const getVendorPayablesByVendorIdService = async (vendorId, page = 1, limit = 10) => {
    return getVendorPayablesService({
        vendorId,
        page,
        limit,
    });
};

/**
 * Get vendor payable records by order ID
 */
export const getVendorPayablesByOrderIdService = async (orderId) => {
    try {
        return await VendorPayable.find({ order: orderId }).populate(
            "vendor vendorOrder settlements"
        );
    } catch (error) {
        console.error(`Error fetching vendor payables for order ${orderId}:`, error);
        throw error;
    }
};

/**
 * Settle a vendor payable record (Admin only)
 * Records the payout and updates the remaining balance
 */
export const settleVendorPayableService = async ({
    payableId,
    amount,
    payoutMethod = "BANK_TRANSFER",
    payoutReference,
    adminId,
    notes
}) => {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        const payable = await VendorPayable.findById(payableId).session(session);
        if (!payable) {
            throw new HTTP404Error("Vendor payable record not found");
        }

        if (amount > payable.remainingAmount) {
            throw new HTTP400Error(`Settlement amount (${amount}) exceeds remaining balance (${payable.remainingAmount})`);
        }

        // 1. Create Settlement Record
        const [settlement] = await VendorOrderPaymentSettlement.create([
            {
                vendor: payable.vendor,
                vendorOrder: payable.vendorOrder,
                order: payable.order,
                grossAmount: payable.grossAmount,
                commissionAmount: payable.commissionAmount,
                logisticsDeduction: payable.logisticsCost,
                refundDeduction: payable.refundAmount,
                netPayableAmount: amount, // Amount being settled now
                payoutStatus: "PAID",
                payoutMethod,
                payoutReference,
                payoutDate: new Date(),
                createdBy: adminId,
                notes
            }
        ], { session });

        // 2. Update VendorPayable balance
        payable.settledAmount = (payable.settledAmount || 0) + amount;
        payable.remainingAmount = payable.remainingAmount - amount;

        // Add settlement reference
        if (!payable.settlements) payable.settlements = [];
        payable.settlements.push(settlement._id);

        // Update Status
        if (payable.remainingAmount <= 0) {
            payable.payableStatus = "SETTLED";
        } else {
            payable.payableStatus = "PARTIALLY_SETTLED";
        }

        await payable.save({ session });

        await session.commitTransaction();
        return {
            payable: mapIds(payable),
            settlement: mapIds(settlement)
        };
    } catch (error) {
        await session.abortTransaction();
        console.error(`Error settling vendor payable ${payableId}:`, error);
        throw error;
    } finally {
        session.endSession();
    }
};
