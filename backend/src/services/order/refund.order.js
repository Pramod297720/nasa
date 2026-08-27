import mongoose from "mongoose";
import { Order } from "../../model/order.js";
import { CustomerPayment } from "../../model/customerPayment.js";
import { VendorOrder } from "../../model/vendorOrder.js";
import { Refund, REFUND_STATUS, REFUND_REASON } from "../../model/refund.js";
import { VendorPayable } from "../../model/vendorPayable.js";
import { PAYMENT_STATUS } from "../../utils/ORDER_STATUS.constants.js";
import { HTTP400Error, HTTP404Error } from "../../errors/httpErrors.js";

// =====================
// 1️⃣ Create Pending Refund (Internal, triggered by system on cancellation)
// =====================
/**
 * Creates a pending refund record for a canceled OrderItem.
 * This is called internally by the system after cancellation is completed.
 * The actual refund is processed later via doRefundService.
 * @param {string} orderItemId - The ID of the canceled OrderItem
 * @param {mongoose.ClientSession} session - MongoDB session for transaction
 * @param {string} reason - Reason for refund (default: cancellation)
 * @returns {Promise<{status: string, refundAmount: number, paymentId: string, orderId: string, refundId: string}>}
 */
export const createRefundService = async (
    orderItemId,
    session = null,
    reason = REFUND_REASON.CANCELLATION,
    { updateItemPaymentStatus = true } = {}
) => {
    // Find the VendorOrder containing this item
    const vendorOrder = await VendorOrder.findOne({ "items._id": orderItemId })
        .populate("orderId")
        .populate("items.product", "name sku")
        .session(session);

    if (!vendorOrder) {
        throw new HTTP404Error("Order item not found");
    }

    // Find the specific item
    const item = vendorOrder.items.id(orderItemId);
    if (!item) {
        throw new HTTP404Error("Order item not found");
    }

    // Check if refund already exists for this item
    const existingRefund = await Refund.findOne({ orderItemId: orderItemId }).session(session);
    if (existingRefund) {
        throw new HTTP400Error("Refund already exists for this order item");
    }

    // Calculate refund amount (price * quantity)
    const refundAmount = (item.priceAtPurchase || 0) * (item.quantity || 1);

    // Find the order
    const order = await Order.findById(vendorOrder.orderId._id || vendorOrder.orderId)
        .populate("customerPayments")
        .session(session);

    if (!order) {
        throw new HTTP404Error("Order not found");
    }

    // Find the payment that was completed for this order
    const payment = order.customerPayments?.find(p =>
        p.status === PAYMENT_STATUS.COMPLETED.value
    );

    if (!payment) {
        throw new HTTP400Error("No completed payment found for this order. Refund not applicable.");
    }

    // Create the Refund record
    const refundData = {
        orderId: order._id,
        orderIdString: order.orderId,
        vendorOrderId: vendorOrder._id,
        orderItemId: orderItemId,
        customerPaymentId: payment._id,
        productSnapshot: {
            productId: item.product?._id || item.product,
            variantId: item.variant || null,
            name: item.nameSnapshot || item.product?.name || "Unknown Product",
            sku: item.skuSnapshot || item.product?.sku || "",
            quantity: item.quantity,
            pricePerUnit: item.priceAtPurchase
        },
        vendorId: item.vendor,
        customerId: order.user,
        amount: refundAmount,
        currency: payment.currency || "NPR",
        status: REFUND_STATUS.PENDING,
        reason: reason,
        originalPaymentMethod: payment.method,
        originalTxnId: payment.txnId || null,
        requestedAt: new Date()
    };

    const [refund] = await Refund.create([refundData], { session });

    // Update CustomerPayment refundStatus to indicate pending refunds
    await CustomerPayment.findByIdAndUpdate(payment._id, {
        refundStatus: PAYMENT_STATUS.PENDING_REFUND.value
    }, { session });

    // Update item's paymentStatus to pending_refund when this service owns the
    // vendor order write. Cancellation flow saves its already-loaded vendor
    // order separately to avoid a version conflict.
    if (updateItemPaymentStatus) {
        item.paymentStatus = PAYMENT_STATUS.PENDING_REFUND.value;
        await vendorOrder.save({ session });
    }

    // Update order's totalRefunded (pending amount)
    // Note: We don't add to totalRefunded until actually refunded
    // But we can track pending refund amount separately if needed

    return {
        status: REFUND_STATUS.PENDING,
        refundAmount: refundAmount,
        refundId: refund._id.toString(),
        paymentId: payment._id.toString(),
        orderId: order.orderId,
        paymentStatus: payment.status,
    };
};


/**
 * Creates full order refund records for a canceled Order.
 * Creates one refund record per completed CustomerPayment for the order.
 * @param {string} orderId - The MongoDB ID or orderId string
 * @param {mongoose.ClientSession} session - MongoDB session for transaction
 * @param {string} reason - Reason for refund
 * @returns {Promise<Object>}
 */
export const createFullOrderRefundService = async (orderId, session = null, reason = REFUND_REASON.CANCELLATION) => {
    // Find the order
    const order = await Order.findOne({
        $or: [{ orderId: orderId }, { _id: mongoose.isValidObjectId(orderId) ? orderId : null }]
    })
        .session(session);

    if (!order) {
        throw new HTTP404Error("Order not found");
    }

    // Find ALL completed payments for this order
    const completedPayments = await CustomerPayment.find({
        orderId: order._id,
        status: PAYMENT_STATUS.COMPLETED.value
    }).session(session);

    if (completedPayments.length === 0) {
        return { message: "No completed payments to refund", refundedAmount: 0 };
    }

    const createdRefunds = [];
    let totalRefundedAmount = 0;

    for (const payment of completedPayments) {
        // Check if a full-order refund already exists for this specific payment
        const existingRefund = await Refund.findOne({
            customerPaymentId: payment._id,
            refundScope: "order"
        }).session(session);

        if (existingRefund) continue;

        // Create the Refund record
        const refundData = {
            refundScope: "order",
            orderId: order._id,
            orderIdString: order.orderId,
            customerPaymentId: payment._id,
            customerId: order.user,
            amount: payment.amount,
            currency: payment.currency || "NPR",
            status: REFUND_STATUS.PENDING,
            reason: reason,
            originalPaymentMethod: payment.method,
            originalTxnId: payment.txnId || null,
            requestedAt: new Date()
        };

        const [refund] = await Refund.create([refundData], { session });
        createdRefunds.push(refund);
        totalRefundedAmount += payment.amount;

        // Update CustomerPayment refundStatus
        await CustomerPayment.findByIdAndUpdate(payment._id, {
            refundStatus: PAYMENT_STATUS.PENDING_REFUND.value
        }, { session });
    }

    return {
        status: REFUND_STATUS.PENDING,
        refundedAmount: totalRefundedAmount,
        refundCount: createdRefunds.length,
        orderId: order.orderId,
        refundStatus: PAYMENT_STATUS.PENDING_REFUND.value
    };
};





// =====================
// 2️⃣ Do Refund (Process the actual payout/refund)
// =====================
/**
 * Executes the refund transaction (e.g., bank transfer, wallet, plugin)
 * Updates payment and order totals, marks item as refunded
 * @param {Object} validatedData - Validated data from doRefundSchema
 * @param {string} validatedData.refundId - The ID of the Refund record
 * @param {string} validatedData.refundTxnId - The transaction ID for the refund (required)
 * @param {Array} validatedData.attachments - Proof attachments (optional)
 * @param {string} processedBy - The user ID who processed the refund
 * @returns {Promise<{status: string, refundedAmount: number, refundId: string, orderId: string}>}
 */
export const processRefundService = async (validatedData, processedBy = null) => {
    const { refundId, refundTxnId, attachments } = validatedData;

    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        const refund = await Refund.findById(refundId).session(session);
        if (!refund) {
            throw new HTTP404Error("Refund record not found");
        }

        if (refund.status === REFUND_STATUS.COMPLETED) {
            throw new HTTP400Error("Refund has already been processed");
        }

        if (refund.status === REFUND_STATUS.CANCELLED) {
            throw new HTTP400Error("Refund has been cancelled");
        }

        // Update refund record
        refund.status = REFUND_STATUS.COMPLETED;
        refund.processedAt = new Date();
        refund.completedAt = new Date();
        refund.refundMethod = refund.originalPaymentMethod; // Default to original method
        refund.refundTxnId = refundTxnId;
        refund.processedBy = processedBy;

        // Add proof attachments if provided
        if (attachments && attachments.length > 0) {
            refund.refundProofAttachments = attachments.map(att => ({
                url: att.url,
                publicId: att.publicId,
                resourceType: att.resourceType || 'raw',
                type: att.type,
                createdAt: att.createdAt || new Date(),
                altText: att.altText || null
            }));
        }

        await refund.save({ session });

        // Update order's totalRefunded
        const order = await Order.findById(refund.orderId).session(session);
        if (order) {
            order.totalRefunded = (order.totalRefunded || 0) + refund.amount;
            await order.save({ session, validateModifiedOnly: true });
        }

        // Update vendor order item's paymentStatus
        const vendorOrder = await VendorOrder.findById(refund.vendorOrderId).session(session);
        if (vendorOrder) {
            const item = vendorOrder.items.id(refund.orderItemId);
            if (item) {
                item.paymentStatus = PAYMENT_STATUS.REFUNDED.value;
                await vendorOrder.save({ session });
            }
        }

        // Update CustomerPayment refundStatus
        await updatePaymentRefundStatus(refund.customerPaymentId, session);

        // Adjust VendorPayable upon refund
        const vendorPayable = await VendorPayable.findOne({ orderItem: refund.orderItemId }).session(session);
        if (vendorPayable) {
            vendorPayable.refundAmount = (vendorPayable.refundAmount || 0) + refund.amount;
            vendorPayable.netPayableAmount = Math.max(0, vendorPayable.netPayableAmount - refund.amount);
            vendorPayable.remainingAmount = Math.max(0, vendorPayable.remainingAmount - refund.amount);

            // Adjust status if fully refunded
            if (vendorPayable.netPayableAmount === 0 && vendorPayable.remainingAmount === 0) {
                vendorPayable.payableStatus = "SETTLED";
            } else if (vendorPayable.remainingAmount <= 0) {
                vendorPayable.payableStatus = "SETTLED";
            }

            await vendorPayable.save({ session });
        }

        await session.commitTransaction();

        return {
            status: REFUND_STATUS.COMPLETED,
            refundedAmount: refund.amount,
            refundId: refund._id.toString(),
            orderId: refund.orderIdString,
            refundTxnId: refund.refundTxnId,
            processedAt: refund.processedAt,
            hasProofAttachments: (refund.refundProofAttachments?.length || 0) > 0
        };
    } catch (error) {
        await session.abortTransaction();
        throw error;
    } finally {
        session.endSession();
    }
};

/**
 * Helper to update CustomerPayment refundStatus based on all refunds
 */
async function updatePaymentRefundStatus(paymentId, session) {
    const refunds = await Refund.find({ customerPaymentId: paymentId }).session(session);
    const payment = await CustomerPayment.findById(paymentId).session(session);

    if (!payment) return;

    const pendingRefunds = refunds.filter(r => r.status === REFUND_STATUS.PENDING);
    const completedRefunds = refunds.filter(r => r.status === REFUND_STATUS.COMPLETED);
    const totalRefunded = completedRefunds.reduce((sum, r) => sum + r.amount, 0);

    let refundStatus;
    if (pendingRefunds.length > 0) {
        refundStatus = PAYMENT_STATUS.PENDING_REFUND.value;
    } else if (totalRefunded >= payment.amount) {
        refundStatus = PAYMENT_STATUS.REFUNDED.value;
    } else if (totalRefunded > 0) {
        refundStatus = PAYMENT_STATUS.PARTIALLY_REFUNDED.value;
    } else {
        refundStatus = null;
    }

    await CustomerPayment.findByIdAndUpdate(paymentId, { refundStatus }, { session });
}



// =====================
// 3️⃣ Get Refund Details for Specific Payment
// =====================
/**
 * Returns refund details for a given CustomerPayment
 * @param {string} paymentId - The ID of the CustomerPayment
 * @returns {Promise<{paymentId: string, orderId: string, refunds: Array, summary: Object}>}
 */
export const getRefundDetailsByPaymentService = async (paymentId) => {
    const payment = await CustomerPayment.findById(paymentId).populate("orderId");
    if (!payment) {
        throw new HTTP404Error("Payment not found");
    }

    const refunds = await Refund.find({ customerPaymentId: paymentId })
        .populate("vendorId", "fullName businessName")
        .sort({ requestedAt: -1 });

    const pendingRefunds = refunds.filter(r => r.status === REFUND_STATUS.PENDING);
    const completedRefunds = refunds.filter(r => r.status === REFUND_STATUS.COMPLETED);

    return {
        paymentId: payment._id.toString(),
        orderId: payment.orderId?.orderId || payment.orderId?.toString(),
        paymentMethod: payment.method,
        paymentStatus: payment.status,
        refundStatus: payment.refundStatus,
        totalPaid: payment.amount,
        refunds: refunds.map(r => ({
            refundId: r._id.toString(),
            orderItemId: r.orderItemId.toString(),
            product: r.productSnapshot,
            amount: r.amount,
            status: r.status,
            reason: r.reason,
            requestedAt: r.requestedAt,
            completedAt: r.completedAt,
            refundTxnId: r.refundTxnId,
            vendor: r.vendorId
        })),
        summary: {
            totalRefunds: refunds.length,
            pendingCount: pendingRefunds.length,
            completedCount: completedRefunds.length,
            pendingAmount: pendingRefunds.reduce((sum, r) => sum + r.amount, 0),
            refundedAmount: completedRefunds.reduce((sum, r) => sum + r.amount, 0)
        }
    };
};



// =====================
// 4️⃣ Get List of Refunds for an Order
// =====================
/**
 * Returns all refunds for a given order
 * @param {string} orderId - The ID of the Order (can be orderId string or _id)
 * @returns {Promise<{orderId: string, refunds: Array, summary: Object}>}
 */
export const getRefundsByOrderService = async (orderId) => {
    // Find order by orderId string or _id
    const order = await Order.findOne({
        $or: [{ orderId: orderId }, { _id: mongoose.isValidObjectId(orderId) ? orderId : null }]
    }).populate("customerPayments");

    if (!order) {
        throw new HTTP404Error("Order not found");
    }

    const refunds = await Refund.find({ orderId: order._id })
        .populate("vendorId", "fullName businessName")
        .sort({ requestedAt: -1 });

    const pendingRefunds = refunds.filter(r => r.status === REFUND_STATUS.PENDING);
    const completedRefunds = refunds.filter(r => r.status === REFUND_STATUS.COMPLETED);

    return {
        orderId: order.orderId,
        orderTotal: order.totalAmount,
        totalPaid: order.totalPaid,
        totalRefunded: order.totalRefunded,
        refunds: refunds.map(r => ({
            refundId: r._id.toString(),
            orderItemId: r.orderItemId.toString(),
            vendorOrderId: r.vendorOrderId.toString(),
            product: r.productSnapshot,
            amount: r.amount,
            status: r.status,
            reason: r.reason,
            originalPaymentMethod: r.originalPaymentMethod,
            originalTxnId: r.originalTxnId || null,
            requestedAt: r.requestedAt,
            completedAt: r.completedAt,
            refundTxnId: r.refundTxnId,
            vendor: r.vendorId
        })),
        summary: {
            totalRefunds: refunds.length,
            pendingCount: pendingRefunds.length,
            completedCount: completedRefunds.length,
            pendingAmount: pendingRefunds.reduce((sum, r) => sum + r.amount, 0),
            refundedAmount: completedRefunds.reduce((sum, r) => sum + r.amount, 0)
        }
    };
};



// =====================
// 5️⃣ Check Refund Status for Specific Item
// =====================
/**
 * Returns refund status for a specific order item
 * @param {string} orderItemId - The ID of the OrderItem
 * @returns {Promise<{hasRefund: boolean, refund: Object | null}>}
 */
export const checkRefundStatusService = async (orderItemId) => {
    const refund = await Refund.findOne({ orderItemId: orderItemId })
        .populate("vendorId", "fullName businessName");

    if (!refund) {
        return {
            hasRefund: false,
            refund: null
        };
    }

    return {
        hasRefund: true,
        refund: {
            refundId: refund._id.toString(),
            orderItemId: refund.orderItemId.toString(),
            product: refund.productSnapshot,
            amount: refund.amount,
            status: refund.status,
            reason: refund.reason,
            originalPaymentMethod: refund.originalPaymentMethod,
            originalTxnId: refund.originalTxnId || null,
            refundMethod: refund.refundMethod,
            refundTxnId: refund.refundTxnId,
            requestedAt: refund.requestedAt,
            completedAt: refund.completedAt,
            vendor: refund.vendorId
        }
    };
};



// =====================
// 6️⃣ Get All Pending Refunds (Admin use)
// =====================
/**
 * Returns all pending refunds for admin to process
 * @param {Object} options - Pagination and filter options
 * @returns {Promise<{refunds: Array, pagination: Object}>}
 */
export const getPendingRefundsService = async ({
    page = 1,
    pageSize = 20,
    vendorId = null
} = {}) => {
    const query = { status: REFUND_STATUS.PENDING };
    if (vendorId) {
        query.vendorId = vendorId;
    }

    const skip = (page - 1) * pageSize;

    const [refunds, total] = await Promise.all([
        Refund.find(query)
            .populate("vendorId", "fullName businessName")
            .populate("customerId", "fullName email phone")
            .sort({ requestedAt: 1 }) // Oldest first
            .skip(skip)
            .limit(pageSize),
        Refund.countDocuments(query)
    ]);

    return {
        refunds: refunds.map(r => ({
            refundId: r._id.toString(),
            orderId: r.orderIdString,
            orderItemId: r.orderItemId.toString(),
            product: r.productSnapshot,
            amount: r.amount,
            currency: r.currency,
            status: r.status,
            reason: r.reason,
            originalPaymentMethod: r.originalPaymentMethod,
            originalTxnId: r.originalTxnId || null,
            requestedAt: r.requestedAt,
            vendor: r.vendorId,
            customer: r.customerId
        })),
        pagination: {
            currentPage: page,
            pageSize,
            total,
            totalPages: Math.ceil(total / pageSize),
            hasNextPage: page < Math.ceil(total / pageSize),
            hasPrevPage: page > 1
        }
    };
};



// =====================
// 7️⃣ Cancel Refund (Admin use)
// =====================
/**
 * Cancels a pending refund
 * @param {string} refundId - The ID of the Refund record
 * @param {string} reason - Reason for cancellation
 * @returns {Promise<{status: string, refundId: string}>}
 */
export const cancelRefundService = async (refundId, reason = "") => {
    const refund = await Refund.findById(refundId);
    if (!refund) {
        throw new HTTP404Error("Refund record not found");
    }

    if (refund.status !== REFUND_STATUS.PENDING) {
        throw new HTTP400Error("Only pending refunds can be cancelled");
    }

    refund.status = REFUND_STATUS.CANCELLED;
    refund.remarks = reason || "Refund cancelled";
    await refund.save();

    // Update payment refundStatus
    await updatePaymentRefundStatusNonTxn(refund.customerPaymentId);

    // Revert item paymentStatus back to completed
    const vendorOrder = await VendorOrder.findById(refund.vendorOrderId);
    if (vendorOrder) {
        const item = vendorOrder.items.id(refund.orderItemId);
        if (item) {
            item.paymentStatus = PAYMENT_STATUS.COMPLETED.value;
            await vendorOrder.save();
        }
    }

    return {
        status: REFUND_STATUS.CANCELLED,
        refundId: refund._id.toString()
    };
};

/**
 * Helper to update CustomerPayment refundStatus (non-transactional)
 */
async function updatePaymentRefundStatusNonTxn(paymentId) {
    const refunds = await Refund.find({ customerPaymentId: paymentId });
    const payment = await CustomerPayment.findById(paymentId);

    if (!payment) return;

    const pendingRefunds = refunds.filter(r => r.status === REFUND_STATUS.PENDING);
    const completedRefunds = refunds.filter(r => r.status === REFUND_STATUS.COMPLETED);
    const totalRefunded = completedRefunds.reduce((sum, r) => sum + r.amount, 0);

    let refundStatus;
    if (pendingRefunds.length > 0) {
        refundStatus = PAYMENT_STATUS.PENDING_REFUND.value;
    } else if (totalRefunded >= payment.amount) {
        refundStatus = PAYMENT_STATUS.REFUNDED.value;
    } else if (totalRefunded > 0) {
        refundStatus = PAYMENT_STATUS.PARTIALLY_REFUNDED.value;
    } else {
        refundStatus = null;
    }

    await CustomerPayment.findByIdAndUpdate(paymentId, { refundStatus });
}
