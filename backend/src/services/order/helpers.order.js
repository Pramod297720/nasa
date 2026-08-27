import { Order } from "../../model/order.js";
import { Product } from "../../model/product.js";
import { StockAdjustment } from "../../model/stockAdjustment.js";
import { Refund, REFUND_STATUS } from "../../model/refund.js";
import { ORDER_STATUS, PAYMENT_STATUS, LOGISTICS_STATUS, CANCELLATION_STATUS, ORDER_ITEM_STATUS, PAYMENT_METHOD } from "../../utils/ORDER_STATUS.constants.js";
import mongoose from "mongoose";
import { createNotificationService } from "../notification.js";

/**
 * Derive item status from paymentStatus, logisticsStatus, and cancellation
 * This is a computed property, not stored in DB
 * @param {Object} item - Order item with paymentStatus, logisticsStatus, cancellation
 * @returns {string} - Derived status value
 */
export const getDerivedItemStatus = (item, paymentMethod) => {
    const { paymentStatus, logisticsStatus, cancellation } = item;

    // Cancelled always wins
    if (cancellation?.status === CANCELLATION_STATUS.COMPLETED.value) {
        return "cancelled";
    }

    // Payment failure cancels only prepaid orders
    if (
        paymentMethod !== PAYMENT_METHOD.COD.value &&
        paymentStatus === PAYMENT_STATUS.FAILED.value
    ) {
        return "cancelled";
    }

    // Logistics-driven states
    switch (logisticsStatus) {

        case LOGISTICS_STATUS.DELIVERED.value:
            return "delivered";

        case LOGISTICS_STATUS.OUT_FOR_DELIVERY.value:
            return "out_for_delivery";

        case LOGISTICS_STATUS.IN_TRANSIT.value:
            return "shipped";

        case LOGISTICS_STATUS.PACKED.value:
            return "packed";

        case LOGISTICS_STATUS.FAILED.value:
            return "shipped";

        case LOGISTICS_STATUS.PENDING.value:
        default:

            // COD orders are confirmed immediately
            if (paymentMethod === PAYMENT_METHOD.COD.value) {
                return "confirmed";
            }

            // Prepaid orders must be paid first
            if (paymentStatus === PAYMENT_STATUS.COMPLETED.value) {
                return "confirmed";
            }

            return "pending";
    }
};

const getAddressName = (shippingAddress = {}, user = {}) =>
    shippingAddress.receiverFullName ||
    shippingAddress.fullName ||
    shippingAddress.name ||
    user.name ||
    user.fullName ||
    "N/A";

const getAddressPhone = (shippingAddress = {}, user = {}) =>
    shippingAddress.phoneNumber1 ||
    shippingAddress.phone1 ||
    shippingAddress.phone ||
    user.phone ||
    "N/A";

const getAddressPhone2 = (shippingAddress = {}) =>
    shippingAddress.phoneNumber2 ||
    shippingAddress.phone2 ||
    "";

/**
 * Generate a unique 8-character order ID using [A-Za-z0-9]
 * @param {ClientSession} session - MongoDB session for uniqueness check
 * @returns {Promise<string>} - Unique order ID
 */
export const createOrderId = async (session = null) => {
    const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
    let orderId;
    let isUnique = false;

    while (!isUnique) {
        orderId = "";
        for (let i = 0; i < 8; i++) {
            orderId += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        const query = Order.findOne({ orderId });
        if (session) query.session(session);
        const existing = await query;
        if (!existing) isUnique = true;
    }

    return orderId;
};

/**
 * Deduct stock and create stock adjustment records - ALL within the same session
 */
export const deductStockAndCreateAdjustments = async ({ itemsByVendor, systemUserId, reqUserId, session }) => {
    for (const [vendorId, vendorItems] of Object.entries(itemsByVendor)) {

        // Deduct stock for each item
        for (const item of vendorItems) {
            const product = await Product.findById(item.product).session(session);
            if (!product) continue;

            if (item.variant) {
                const variant = product.variants.find(
                    (v) => v._id.toString() === item.variant.toString()
                );
                if (variant) {
                    variant.quantity -= item.quantity;
                    // Recalculate total product quantity from variants
                    product.quantity = product.variants.reduce(
                        (sum, v) => sum + (v.quantity || 0),
                        0
                    );
                }
            } else {
                product.quantity -= item.quantity;
            }

            await product.save({ session });
        }

        // Create stock adjustment record (WITH session)
        const adjustmentItems = vendorItems.map((item) => {
            const obj = { product: item.product, quantity: item.quantity };
            if (item.variant) obj.variant = item.variant;
            return obj;
        });

        const stockAdjustment = new StockAdjustment({
            adjustmentType: "deduction",
            adjustmentReason: `Order placement by user ${reqUserId}`,
            note: "Auto stock deduction from order creation",
            vendor: mongoose.Types.ObjectId.createFromHexString(vendorId),
            items: adjustmentItems,
            createdBy: systemUserId,
        });

        await stockAdjustment.save({ session });
    }
};




/**
 * Derive aggregate order status based on all vendor orders and their items
 * @param {string} orderId - MongoDB Order _id
 * @returns {Promise<string>} - Derived ORDER_STATUS value
 */
export const deriveOrderStatusFromOrderId = async (orderId) => {
    // Fetch the order with all vendor orders and items
    const order = await Order.findById(orderId)
        .populate({
            path: "vendorOrders",
            populate: { path: "items" } // populate items inside vendorOrders
        });

    if (!order) throw new Error("Order not found");

    // Flatten all items from all vendor orders
    const allItems = order.vendorOrders.flatMap(vo => vo.items);

    if (allItems.length === 0) return ORDER_STATUS.CONFIRMED.value;

    // Map items to derived item status
    const statuses = allItems.map(getDerivedItemStatus);

    // === Logic for aggregate status ===
    const allCancelled = statuses.every(s => s === ORDER_ITEM_STATUS.CANCELLED.value);
    if (allCancelled) return ORDER_STATUS.CANCELLED.value;

    const hasCancelled = statuses.some(s => s === ORDER_ITEM_STATUS.CANCELLED.value);
    const hasActive = statuses.some(s => s !== ORDER_ITEM_STATUS.CANCELLED.value);
    if (hasCancelled && hasActive) return ORDER_STATUS.PARTIALLY_CANCELLED.value;

    const allDelivered = statuses.every(s => s === ORDER_ITEM_STATUS.DELIVERED.value);
    if (allDelivered) return ORDER_STATUS.DELIVERED.value;

    const hasDelivered = statuses.some(s => s === ORDER_ITEM_STATUS.DELIVERED.value);
    const hasInTransit = statuses.some(s =>
        [ORDER_ITEM_STATUS.PACKED.value, ORDER_ITEM_STATUS.IN_TRANSIT.value].includes(s)
    );
    if (hasDelivered && hasInTransit) return ORDER_STATUS.PARTIALLY_DELIVERED.value;

    const hasProcessing = statuses.some(s =>
        [ORDER_ITEM_STATUS.PACKED.value, ORDER_ITEM_STATUS.IN_TRANSIT.value].includes(s)
    );
    if (hasProcessing) return ORDER_STATUS.PROCESSING.value;

    return ORDER_STATUS.CONFIRMED.value;
};

/**
 * Derive the aggregate order status based on all order item statuses
 * @param {Array} items - Array of order items
 * @returns {string} - Derived order status value
 */
export const deriveOrderStatus = (items) => {
    if (!items || items.length === 0) {
        return ORDER_STATUS.CONFIRMED.value;
    }

    // Map each item to its "derived" internal status
    const statuses = items.map(item => getDerivedItemStatus(item));

    // 1️⃣ All items cancelled → order cancelled
    if (statuses.every(s => s === ORDER_ITEM_STATUS.CANCELLED.value)) {
        return ORDER_STATUS.CANCELLED.value;
    }

    // 2️⃣ Some items cancelled, others active → partially cancelled
    const hasCancelled = statuses.some(s => s === ORDER_ITEM_STATUS.CANCELLED.value);
    const hasActive = statuses.some(s => s !== ORDER_ITEM_STATUS.CANCELLED.value);
    if (hasCancelled && hasActive) {
        return ORDER_STATUS.PARTIALLY_CANCELLED.value;
    }

    // 3️⃣ All items delivered → order delivered
    if (statuses.every(s => s === ORDER_ITEM_STATUS.DELIVERED.value)) {
        return ORDER_STATUS.DELIVERED.value;
    }

    // 4️⃣ Some items delivered, some in transit → partially delivered
    const hasDelivered = statuses.some(s => s === ORDER_ITEM_STATUS.DELIVERED.value);
    const hasInTransit = statuses.some(s =>
        [ORDER_ITEM_STATUS.PACKED.value, ORDER_ITEM_STATUS.IN_TRANSIT.value, ORDER_ITEM_STATUS.OUT_FOR_DELIVERY?.value].includes(s)
    );
    if (hasDelivered && hasInTransit) {
        return ORDER_STATUS.PARTIALLY_DELIVERED.value;
    }

    // 5️⃣ Any item being processed → processing
    if (statuses.some(s =>
        [ORDER_ITEM_STATUS.PACKED.value, ORDER_ITEM_STATUS.IN_TRANSIT.value, ORDER_ITEM_STATUS.OUT_FOR_DELIVERY?.value].includes(s)
    )) {
        return ORDER_STATUS.PROCESSING.value;
    }

    // 6️⃣ Default → confirmed
    return ORDER_STATUS.CONFIRMED.value;
};

/**
 * Transform VendorOrder document to frontend-friendly format
 * @param {Object} vendorOrderDoc - Mongoose VendorOrder document
 * @param {Array} refunds - Array of refund records for this vendor order
 */
export const transformVendorOrder = (mainOrder, vendorOrderDoc, refunds = []) => {
    if (!vendorOrderDoc) return null;

    const vendorOrder = vendorOrderDoc.toObject ? vendorOrderDoc.toObject() : vendorOrderDoc;


    // Create a map of refunds by orderItemId for quick lookup
    const refundsByItemId = new Map();
    for (const refund of refunds) {
        refundsByItemId.set(refund.orderItemId?.toString(), refund);
    }

    const paymentMethod =
        mainOrder.paymentMethod ||
        mainOrder.customerPayments?.[0]?.method;

    // Map items
    const items = (vendorOrder.items || []).map((item) => {
        const itemTotal = (item.priceAtPurchase || 0) * (item.quantity || 1);
        const derivedStatus = getDerivedItemStatus(item, paymentMethod);
        const itemRefund = refundsByItemId.get(item._id?.toString());
        return {
            id: item._id?.toString(),
            name: item.nameSnapshot || item.product?.name || "Unknown Product",
            image: item.product?.thumbnailImage?.url || null,
            sku: item.skuSnapshot || item.product?.sku || "N/A",
            quantity: item.quantity || 1,
            price: item.priceAtPurchase || 0,
            total: itemTotal,
            status: derivedStatus,
            logisticsStatus: item.logisticsStatus || "pending",
            paymentStatus: item.paymentStatus || "pending",
            variant: item.variant?.name || null,
            return: item.return?.hasReturn ? {
                hasReturn: true,
                status: item.return.status || null,
                reason: item.return.reason || null,
                requestedAt: item.return.requestedAt || null,
                approvedAt: item.return.approvedAt || null,
                rejectedAt: item.return.rejectedAt || null,
                pickedUpAt: item.return.pickedUpAt || null,
                receivedAt: item.return.receivedAt || null,
                refundedAt: item.return.refundedAt || null,
                logisticsInfo: item.return.logisticsInfo || null,
            } : null,
            refund: itemRefund ? {
                refundId: itemRefund._id?.toString(),
                amount: itemRefund.amount,
                status: itemRefund.status,
                reason: itemRefund.reason,
                requestedAt: itemRefund.requestedAt,
                completedAt: itemRefund.completedAt
            } : null
        };
    });

    const subtotal = items.reduce((sum, i) => sum + i.total, 0);
    const discount = mainOrder.discount || 0;
    const totalAmount = subtotal - discount;

    // Statistics
    const statistics = {
        totalItems: items.length,
        delivered: items.filter((i) => i.status === "delivered").length,
        inProgress: items.filter((i) => ["processing", "shipped"].includes(i.status)).length,
        cancelled: items.filter((i) => i.status === "cancelled").length,
        paymentPending: items.filter((i) => i.paymentStatus === "pending").length,
        paymentCompleted: items.filter((i) => i.paymentStatus === "completed").length,
    };

    // Get user info from Order model (user field is populated with name, email, phone)
    let user = mainOrder.user || {};
    // If user is not populated, fallback to vendorOrder.user (for edge cases)
    if ((!user || Object.keys(user).length === 0) && vendorOrderDoc.user) {
        user = vendorOrderDoc.user;
    }
    const shippingAddress = mainOrder.shippingAddress || {};

    // Extract populated location data
    const province = shippingAddress.province?.name || shippingAddress.province || "N/A";
    const district = shippingAddress.district?.name || shippingAddress.district || "N/A";
    const municipality = shippingAddress.municipality?.name || shippingAddress.municipality || "N/A";
    return {
        vendorOrderId: vendorOrder._id?.toString(),
        orderId: mainOrder.orderId || mainOrder._id?.toString(),
        status: vendorOrder.status || "pending",
        orderOpen: vendorOrder.orderOpen,
        orderClosedDate: vendorOrder.orderClosedDate,
        placedAt: mainOrder.orderDate || mainOrder.createdAt || new Date(),

        // Vendor info
        vendor: {
            id: vendorOrder.vendor?._id?.toString() || vendorOrder.vendor?.toString(),
            name: vendorOrder.vendor?.vendorName || "Unknown Vendor",
            email: vendorOrder.vendor?.vendorEmail || "N/A",
            phone: vendorOrder.vendor?.vendorPhone || "N/A",
        },

        // Customer info from mainOrder
        customer: {
            name: getAddressName(shippingAddress, user),
            phone: getAddressPhone(shippingAddress, user),
            shippingAddress: {
                name: getAddressName(shippingAddress, user),
                receiverFullName: getAddressName(shippingAddress, user),
                phone: getAddressPhone(shippingAddress, user),
                phone1: getAddressPhone(shippingAddress, user),
                phoneNumber1: getAddressPhone(shippingAddress, user),
                phone2: getAddressPhone2(shippingAddress),
                phoneNumber2: getAddressPhone2(shippingAddress),
                province: province,
                district: district,
                municipality: municipality,
                area: shippingAddress.area || "N/A",
                landmark: shippingAddress.landmark || "",
                postalCode: shippingAddress.postalCode || "",
            },
        },

        // Pricing
        pricing: {
            subtotal,
            discount,
            total: totalAmount,
        },

        // Logistics Information
        logisticsInfo: vendorOrder.logisticsInfo,
        statistics,
        items,
        timeline: mainOrder.timeline || [],
        notes: mainOrder.notes || [],
    };
};


/**
 * Get all items from an order's vendorOrders
 * @param {Object} order - Order document with vendorOrders populated
 * @returns {Array} - Flattened array of all items
 */
export const getAllOrderItems = (order) => {
    if (!order) return [];
    const items = [];
    for (const vendorOrder of order.vendorOrders || []) {
        for (const item of vendorOrder.items || []) {
            items.push({
                ...item,
                vendorOrderId: vendorOrder._id,
                vendor: vendorOrder.vendor || item.vendor
            });
        }
    }
    return items;
};

// Assume `order` is the newly created order object
export const sendOrderCreatedNotification = async (order) => {
    try {
        // Notify customer
        await createNotificationService({
            title: "Order Placed Successfully",
            message: `Your order ${order.orderId} has been placed successfully! Total: NPR ${order.totalAmount}`,
            relatedModel: "Order",
            relatedId: order._id,
            user: order.user,
        });

        // Count items per vendor from vendorOrders
        const itemsPerVendor = {};
        for (const vendorOrder of order.vendorOrders || []) {
            const vendorId = vendorOrder.vendor?._id?.toString() || vendorOrder.vendor?.toString();
            if (vendorId) {
                itemsPerVendor[vendorId] = (vendorOrder.items || []).length;
            }
        }

        // Notify each vendor involved in the order
        for (const vendorOrder of order.vendorOrders || []) {
            const vendorId = vendorOrder.vendor?._id?.toString() || vendorOrder.vendor?.toString();
            const itemCount = (vendorOrder.items || []).length;

            await createNotificationService({
                title: "New Order Received",
                message: `You have a new order (${order.orderId}) containing ${itemCount} item(s).`,
                relatedModel: "Order",
                relatedId: order._id,
                createdForVendor: vendorId,
                type: "vendor",
            });
        }

        console.log("Order notifications sent successfully.");
    } catch (error) {
        console.error("Failed to send order notifications:", error.message);
    }
};



export const transformOrder = (orderDoc, refunds = []) => {
    if (!orderDoc) return null;

    // Convert mongoose document to plain object
    const apiOrder = orderDoc.toObject ? orderDoc.toObject() : orderDoc;

    // Build vendor groups from vendorOrders
    const vendorMap = new Map();

    // Create a map of refunds by orderItemId for quick lookup
    const refundsByItemId = new Map();
    for (const refund of refunds) {
        refundsByItemId.set(refund.orderItemId?.toString(), refund);
    }

    for (const vendorOrder of apiOrder.vendorOrders || []) {
        const vendorId = vendorOrder.vendor?._id?.toString() || vendorOrder.vendor?.toString() || "unknown";
        const vendorName = vendorOrder.vendor?.vendorName || "Unknown Vendor";

        if (!vendorMap.has(vendorId)) {
            vendorMap.set(vendorId, {
                id: vendorId,
                vendorName,
                vendorOrderId: vendorOrder._id?.toString(),
                status: vendorOrder.status,
                orderOpen: vendorOrder.orderOpen,
                items: [],
                subtotal: 0,
                shippingCharges: vendorOrder.shippingCharges || 0,
                logisticsInfo: vendorOrder.logisticsInfo || null,
            });
        }

        const vendor = vendorMap.get(vendorId);

        for (const item of vendorOrder.items || []) {
            const itemTotal = (item.priceAtPurchase || 0) * (item.quantity || 1);
            const derivedStatus = getDerivedItemStatus(item);
            const itemRefund = refundsByItemId.get(item._id?.toString());

            vendor.items.push({
                id: item._id?.toString(),
                name: item.nameSnapshot || item.product?.name || "Unknown Product",
                sku: item.skuSnapshot || item.product?.sku || "N/A",
                quantity: item.quantity || 1,
                price: item.priceAtPurchase || 0,
                total: itemTotal,
                status: derivedStatus,
                paymentStatus: item.paymentStatus || "pending",
                fulfillmentStatus: item.logisticsStatus || "pending",
                logisticsStatus: item.logisticsStatus || "pending",
                return: item.return || null,
                image: item.product?.thumbnailImage?.url || null,
                // Refund info for this item
                refund: itemRefund ? {
                    refundId: itemRefund._id?.toString(),
                    amount: itemRefund.amount,
                    status: itemRefund.status,
                    reason: itemRefund.reason,
                    requestedAt: itemRefund.requestedAt,
                    completedAt: itemRefund.completedAt,
                    attachments: itemRefund.refundProofAttachments || [],
                    attachments: itemRefund.refundProofAttachments || []
                } : null
            });

            vendor.subtotal += itemTotal;
        }
    }

    // Calculate aggregate pricing from vendors
    const subtotal = Array.from(vendorMap.values()).reduce((sum, v) => sum + v.subtotal, 0);
    const shippingCharges = Array.from(vendorMap.values()).reduce((sum, v) => sum + v.shippingCharges, 0);
    const discount = apiOrder.discount || 0;
    const totalAmount = apiOrder.totalAmount || (subtotal + shippingCharges - discount);

    const allItems = Array.from(vendorMap.values()).flatMap((v) => v.items);

    const statistics = {
        totalItems: allItems.length,
        delivered: allItems.filter((i) => i.status === "delivered").length,
        inProgress: allItems.filter((i) =>
            ["processing", "shipped"].includes(i.status)
        ).length,
        cancelled: allItems.filter((i) => i.status === "cancelled").length,
        // Payment status statistics
        paymentPending: allItems.filter((i) => i.paymentStatus === "pending").length,
        paymentCompleted: allItems.filter((i) => i.paymentStatus === "completed").length,
        paymentFailed: allItems.filter((i) => i.paymentStatus === "failed").length,
        paymentRefunded: allItems.filter((i) => ["refunded", "partially_refunded"].includes(i.paymentStatus)).length,
        paymentPendingRefund: allItems.filter((i) => i.paymentStatus === "pending_refund").length,
    };

    // Compute refunds summary and list
    const pendingRefunds = refunds.filter(r => r.status === REFUND_STATUS.PENDING);
    const completedRefunds = refunds.filter(r => r.status === REFUND_STATUS.COMPLETED);
    const refundsData = {
        summary: {
            total: refunds.length,
            pending: pendingRefunds.length,
            completed: completedRefunds.length,
            pendingAmount: pendingRefunds.reduce((sum, r) => sum + (r.amount || 0), 0),
            refundedAmount: completedRefunds.reduce((sum, r) => sum + (r.amount || 0), 0),
        },
        records: refunds.map(r => ({
            refundId: r._id?.toString(),
            orderItemId: r.orderItemId?.toString(),
            vendorOrderId: r.vendorOrderId?.toString(),
            product: r.productSnapshot,
            amount: r.amount,
            currency: r.currency || "NPR",
            status: r.status,
            reason: r.reason,
            originalPaymentMethod: r.originalPaymentMethod,
            originalTxnId: r.originalTxnId || null,
            refundMethod: r.refundMethod || null,
            refundTxnId: r.refundTxnId || null,
            requestedAt: r.requestedAt,
            processedAt: r.processedAt || null,
            completedAt: r.completedAt || null,
            remarks: r.remarks || null,
            attachments: r.refundProofAttachments || []
        }))
    };

    return {
        orderId: apiOrder.orderId,
        status: apiOrder.status || "pending",
        placedAt: apiOrder.orderDate || apiOrder.createdAt,

        customer: {
            name: getAddressName(apiOrder.shippingAddress, apiOrder.user),

            email: apiOrder.user?.email || "N/A",

            phone: getAddressPhone(apiOrder.shippingAddress, apiOrder.user),

            shippingAddress: {
                name: getAddressName(apiOrder.shippingAddress, apiOrder.user),
                receiverFullName: getAddressName(apiOrder.shippingAddress, apiOrder.user),
                phone: getAddressPhone(apiOrder.shippingAddress, apiOrder.user),
                phone1: getAddressPhone(apiOrder.shippingAddress, apiOrder.user),
                phoneNumber1: getAddressPhone(apiOrder.shippingAddress, apiOrder.user),
                phone2: getAddressPhone2(apiOrder.shippingAddress),
                phoneNumber2: getAddressPhone2(apiOrder.shippingAddress),
                province: apiOrder.shippingAddress?.province || "N/A",
                district: apiOrder.shippingAddress?.district || "N/A",
                municipality: apiOrder.shippingAddress?.municipality || "N/A",
                area: apiOrder.shippingAddress?.area || "N/A",
                landmark: apiOrder.shippingAddress?.landmark || "",
                postalCode: apiOrder.shippingAddress?.postalCode || "",
            },
        },

        payment: (() => {
            const payments = apiOrder.customerPayments || [];

            if (payments.length === 0) {
                return {
                    method: apiOrder.paymentMethod || "N/A",
                    txnId: "N/A",
                    status: "pending",
                    amount: totalAmount,
                    paidDate: null,
                };
            }

            // 1. Prefer completed payment
            let selectedPayment = payments.find(p => p.status === "completed");

            // 2. If none completed, use latest payment (last in array)
            if (!selectedPayment) {
                selectedPayment = payments[payments.length - 1];
            }

            return {
                method: selectedPayment.method || apiOrder.paymentMethod || "N/A",
                txnId: selectedPayment.txnId || "N/A",
                status: selectedPayment.status || "pending",
                amount: selectedPayment.amount ?? totalAmount,
                paidDate: selectedPayment.paidDate || null,
            };
        })(),
        customerPayments: (apiOrder.customerPayments || []).map(p => ({
            id: p._id?.toString(),
            method: p.method,
            status: p.status,
            refundStatus: p.refundStatus || null,
            amount: p.amount,
            txnId: p.txnId,
            paidDate: p.paidDate,
        })),

        pricing: {
            subtotal,
            shippingCharges,
            discount,
            total: totalAmount,
            totalPaid: apiOrder.totalPaid || 0,
            totalRefunded: apiOrder.totalRefunded || 0,
            remainingAmount: apiOrder.remainingAmount || (totalAmount - (apiOrder.totalPaid || 0)),
        },

        statistics,

        refunds: refundsData,

        vendors: Array.from(vendorMap.values()),

        timeline: apiOrder.timeline || [],
        notes: apiOrder.notes || [],
    };
};


export const deriveOrderStatusFromItems = (items) => {
    // 0️⃣ Empty order (edge case)
    if (!items || items.length === 0) {
        return {
            status: ORDER_STATUS.AWAITING_PAYMENT.value,
            paymentStatus: PAYMENT_STATUS.PENDING.value,
            logisticsStatus: LOGISTICS_STATUS.PENDING.value
        };
    }

    /* =========================
       1️⃣ PAYMENT STATUS
    ========================= */

    const allCompleted = items.every(i => i.paymentStatus === PAYMENT_STATUS.COMPLETED.value);
    const allFailed = items.every(i => i.paymentStatus === PAYMENT_STATUS.FAILED.value);
    const allPendingOrInitiated = items.every(i =>
        i.paymentStatus === PAYMENT_STATUS.PENDING.value ||
        i.paymentStatus === PAYMENT_STATUS.INITIATED.value
    );

    const someCompleted = items.some(i => i.paymentStatus === PAYMENT_STATUS.COMPLETED.value);
    const someNotCompleted = items.some(i => i.paymentStatus !== PAYMENT_STATUS.COMPLETED.value);

    let orderPaymentStatus;

    if (allCompleted) {
        orderPaymentStatus = PAYMENT_STATUS.COMPLETED.value;
    } else if (allFailed) {
        orderPaymentStatus = PAYMENT_STATUS.FAILED.value;
    } else if (allPendingOrInitiated) {
        orderPaymentStatus = PAYMENT_STATUS.PENDING.value;
    } else if (someCompleted && someNotCompleted) {
        orderPaymentStatus = PAYMENT_STATUS.PARTIALLY_PAID.value;
    } else {
        orderPaymentStatus = PAYMENT_STATUS.PENDING.value;
    }

    /* =========================
       2️⃣ LOGISTICS STATUS
    ========================= */

    const allDelivered = items.every(i => i.logisticsStatus === LOGISTICS_STATUS.DELIVERED.value);
    const allPendingLogistics = items.every(i => i.logisticsStatus === LOGISTICS_STATUS.PENDING.value);
    const someInTransit = items.some(i =>
        i.logisticsStatus === LOGISTICS_STATUS.IN_TRANSIT.value ||
        i.logisticsStatus === LOGISTICS_STATUS.OUT_FOR_DELIVERY.value
    );

    let orderLogisticsStatus;

    if (allDelivered) {
        orderLogisticsStatus = LOGISTICS_STATUS.DELIVERED.value;
    } else if (allPendingLogistics) {
        orderLogisticsStatus = LOGISTICS_STATUS.PENDING.value;
    } else if (someInTransit) {
        orderLogisticsStatus = LOGISTICS_STATUS.PARTIALLY_DELIVERED.value;
    } else {
        orderLogisticsStatus = LOGISTICS_STATUS.PARTIALLY_DELIVERED.value;
    }

    /* =========================
       3️⃣ ORDER STATUS (FINAL)
    ========================= */

    const allItemsDelivered = items.every(i => i.status === ORDER_ITEM_STATUS.DELIVERED.value);
    const allItemsCancelled = items.every(i => i.status === ORDER_ITEM_STATUS.CANCELLED.value);

    const anyProcessing = items.some(i =>
        [
            ORDER_ITEM_STATUS.PROCESSING.value,
            ORDER_ITEM_STATUS.PACKED.value,
            ORDER_ITEM_STATUS.SHIPPED.value,
            ORDER_ITEM_STATUS.OUT_FOR_DELIVERY.value
        ].includes(i.status)
    );

    const someDelivered = items.some(i => i.status === ORDER_ITEM_STATUS.DELIVERED.value);

    let orderStatus;

    if (allItemsCancelled) {
        orderStatus = ORDER_STATUS.CANCELLED.value;
    } else if (allItemsDelivered) {
        orderStatus = ORDER_STATUS.DELIVERED.value;
    } else if (orderPaymentStatus === PAYMENT_STATUS.PENDING.value) {
        orderStatus = ORDER_STATUS.AWAITING_PAYMENT.value;
    } else if (anyProcessing) {
        orderStatus = ORDER_STATUS.PROCESSING.value;
    } else if (someDelivered) {
        orderStatus = ORDER_STATUS.PARTIALLY_DELIVERED.value;
    } else {
        orderStatus = ORDER_STATUS.CONFIRMED.value;
    }

    return {
        status: orderStatus,
        paymentStatus: orderPaymentStatus,
        logisticsStatus: orderLogisticsStatus
    };
};
