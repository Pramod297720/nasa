import mongoose from "mongoose";
import { Order } from "../../model/order.js";
import { VendorOrder } from "../../model/vendorOrder.js";
import { HTTP404Error, HTTP422Error } from "../../errors/httpErrors.js";
import { ORDER_STATUS, ORDER_ITEM_STATUS, LOGISTICS_STATUS, PAYMENT_STATUS, CANCELLATION_STATUS, PAYMENT_METHOD } from "../../utils/ORDER_STATUS.constants.js";
import { createVendorPayableService } from "./vendorPayable.order.js";
import { VendorPayable } from "../../model/vendorPayable.js";
import { restockAndAdjustStock } from "./cancel.order.js";
import { createRefundService } from "./refund.order.js";
import { NcmOrder } from "../../model/ncmOrder.js";
import { returnNcmOrder } from "../NCM/ncm.service.js";
import { getDerivedItemStatus } from "./helpers.order.js";

/**
 * Recomputes the vendor order's aggregate status based on its item statuses.
 */
export const recomputeVendorOrderStatus = (vendorOrder, paymentMethod = null) => {
    const items = vendorOrder.items || [];
    const statuses = items.map((item) => getDerivedItemStatus(item, paymentMethod));

    if (statuses.length === 0) {
        vendorOrder.status = ORDER_STATUS.CONFIRMED.value;
        return;
    }

    if (statuses.every((status) => status === ORDER_ITEM_STATUS.CANCELLED.value)) {
        vendorOrder.status = ORDER_STATUS.CANCELLED.value;
    } else if (statuses.some((status) => status === ORDER_ITEM_STATUS.CANCELLED.value)) {
        vendorOrder.status = ORDER_STATUS.PARTIALLY_CANCELLED.value;
    } else if (statuses.every((status) => status === ORDER_ITEM_STATUS.DELIVERED.value)) {
        vendorOrder.status = ORDER_STATUS.DELIVERED.value;
    } else if (statuses.some((status) => status === ORDER_ITEM_STATUS.DELIVERED.value)) {
        vendorOrder.status = ORDER_STATUS.PARTIALLY_DELIVERED.value;
    } else if (statuses.some((status) => [
        ORDER_ITEM_STATUS.PACKED.value,
        ORDER_ITEM_STATUS.IN_TRANSIT.value,
        ORDER_ITEM_STATUS.SHIPPED.value,
        ORDER_ITEM_STATUS.OUT_FOR_DELIVERY.value,
        ORDER_ITEM_STATUS.PROCESSING.value,
    ].includes(status))) {
        vendorOrder.status = ORDER_STATUS.PROCESSING.value;
    } else if (paymentMethod && paymentMethod !== PAYMENT_METHOD.COD.value && statuses.every((status) => status === ORDER_ITEM_STATUS.PENDING.value)) {
        vendorOrder.status = ORDER_STATUS.AWAITING_PAYMENT.value;
    } else {
        vendorOrder.status = ORDER_STATUS.CONFIRMED.value;
    }
};

/**
 * Recomputes the main order's aggregate status based on its vendor order statuses.
 */
export const recomputeOrderStatus = (order) => {
    const vendorStatuses = order.vendorOrders.map(vo => vo.status || vo.vendorStatus);

    if (vendorStatuses.every(s => s === ORDER_STATUS.DELIVERED.value)) {
        order.status = ORDER_STATUS.DELIVERED.value;
    } else if (vendorStatuses.every(s => s === ORDER_STATUS.CANCELLED.value)) {
        order.status = ORDER_STATUS.CANCELLED.value;
    } else if (vendorStatuses.some(s => s === ORDER_STATUS.DELIVERED.value || s === ORDER_STATUS.PARTIALLY_DELIVERED.value)) {
        order.status = ORDER_STATUS.PARTIALLY_DELIVERED.value;
    } else if (vendorStatuses.some(s => s === ORDER_STATUS.CANCELLED.value || s === ORDER_STATUS.PARTIALLY_CANCELLED.value)) {
        order.status = ORDER_STATUS.PARTIALLY_CANCELLED.value;
    } else if (vendorStatuses.some(s => s === ORDER_STATUS.PROCESSING.value)) {
        order.status = ORDER_STATUS.PROCESSING.value;
    } else {
        order.status = ORDER_STATUS.CONFIRMED.value;
    }
};

/**
 * CORE STATE MACHINE COORDINATOR:
 * Applies a specific update to an order item and triggers resulting side-effects
 * (like vendor payables, refunds, stock adjusts) inside the provided transaction session.
 */
export const transitionOrderItemStateService = async (
    orderItem,
    mainOrder,
    vendorOrder,
    updates,
    session,
    reqUserId = null
) => {
    // 1. Capture old state to detect transitions
    const oldLogistics = orderItem.logisticsStatus;
    const oldPayment = orderItem.paymentStatus;
    const oldCancellation = orderItem.cancellation?.status;

    // 2. Apply Updates to the Item
    if (updates.logisticsStatus) {
        orderItem.logisticsStatus = updates.logisticsStatus;

        // Auto-derive legacy flat item status 
        if (updates.logisticsStatus === LOGISTICS_STATUS.DELIVERED.value) {
            orderItem.status = ORDER_ITEM_STATUS.DELIVERED.value;
        } else if (updates.logisticsStatus === LOGISTICS_STATUS.IN_TRANSIT.value) {
            orderItem.status = ORDER_ITEM_STATUS.IN_TRANSIT.value;
        } else if (updates.logisticsStatus === LOGISTICS_STATUS.PACKED.value) {
            orderItem.status = ORDER_ITEM_STATUS.PACKED.value;
        }
    }

    if (updates.paymentStatus) {
        orderItem.paymentStatus = updates.paymentStatus;
    }

    if (updates.cancellation) {
        if (!orderItem.cancellation) {
            orderItem.cancellation = {};
        }

        if (updates.cancellation.requested !== undefined) {
            orderItem.cancellation.requested = updates.cancellation.requested;
            if (updates.cancellation.requested) orderItem.cancellation.requestedAt = new Date();
        }
        if (updates.cancellation.status) {
            orderItem.cancellation.status = updates.cancellation.status;
            if (updates.cancellation.status === CANCELLATION_STATUS.COMPLETED.value) {
                orderItem.cancellation.completedAt = new Date();
                orderItem.status = ORDER_ITEM_STATUS.CANCELLED.value;
            }
        }
        if (updates.cancellation.reason) {
            orderItem.cancellation.reason = updates.cancellation.reason;
        }
    }

    // 3. Detect Specific Transitions and Execute Side-Effects
    const isNowDelivered = (orderItem.logisticsStatus === LOGISTICS_STATUS.DELIVERED.value && oldLogistics !== LOGISTICS_STATUS.DELIVERED.value);
    const isNowCompleted = (orderItem.paymentStatus === PAYMENT_STATUS.COMPLETED.value && oldPayment !== PAYMENT_STATUS.COMPLETED.value);
    const isNowCancelled = (orderItem.cancellation?.status === CANCELLATION_STATUS.COMPLETED.value && oldCancellation !== CANCELLATION_STATUS.COMPLETED.value);

    // SIDE EFFECT A: Vendor Payable Creation
    if (
        (isNowDelivered && orderItem.paymentStatus === PAYMENT_STATUS.COMPLETED.value) ||
        (isNowCompleted && orderItem.logisticsStatus === LOGISTICS_STATUS.DELIVERED.value) ||
        (orderItem.logisticsStatus === LOGISTICS_STATUS.DELIVERED.value && orderItem.paymentStatus === PAYMENT_STATUS.COMPLETED.value && !oldLogistics) // Fallback
    ) {
        // Check if payable already exists
        const existingPayable = await VendorPayable.findOne({ orderItem: orderItem._id }).session(session);

        if (!existingPayable) {
            const grossAmount = (orderItem.priceAtPurchase || 0) * (orderItem.quantity || 1);
            const commissionAmount = orderItem.commissionAmount || 0;
            const logisticsCost = orderItem.shippingCharge || 0;
            const netPayableAmount = grossAmount - commissionAmount - logisticsCost;

            await createVendorPayableService({
                vendor: vendorOrder.vendor,
                vendorOrder: vendorOrder._id,
                order: mainOrder._id,
                orderItem: orderItem._id,

                grossAmount,
                commissionAmount,
                logisticsCost,
                refundAmount: 0,
                netPayableAmount
            }, session);
        }
    }

    // SIDE EFFECT B: Cancellation Logic (Refunds, Restock, NCM)
    if (isNowCancelled) {
        // 1. Restock the item
        const vendorId = orderItem.vendor?._id?.toString() || orderItem.vendor?.toString() || vendorOrder.vendor.toString();
        const stockByVendor = {
            [vendorId]: [orderItem]
        };
        await restockAndAdjustStock(stockByVendor, reqUserId, session);

        // 2. Initiate Refund if necessary
        if ([PAYMENT_STATUS.COMPLETED.value, PAYMENT_STATUS.PARTIALLY_PAID.value].includes(oldPayment)) {
            await createRefundService(orderItem._id, session, undefined, {
                updateItemPaymentStatus: false
            });
            orderItem.paymentStatus = PAYMENT_STATUS.PENDING_REFUND.value;
        }

        // 3. Inform NCM (Best effort)
        try {
            const ncmOrderRecord = await NcmOrder.findOne({
                vendorOrderId: vendorOrder._id,
                type: "DELIVERY"
            }).session(session);

            if (ncmOrderRecord && ncmOrderRecord.ncmOrderId) {
                await returnNcmOrder({
                    orderid: ncmOrderRecord.ncmOrderId,
                    comment: `Item cancelled (Ref: ${mainOrder.orderId})`
                });
            }
        } catch (ncmError) {
            console.error(`Failed to trigger NCM cancellation for item ${orderItem._id}:`, ncmError);
        }
    }

    // 4. Update parent aggregate statuses
    const paymentMethod =
        mainOrder.customerPayments?.[0]?.method ||
        mainOrder.paymentMethod ||
        null;
    recomputeVendorOrderStatus(vendorOrder, paymentMethod);
};

/**
 * Updates the main order status and cascades it down to vendor orders and items.
 */
export const updateOrderStatusService = async (orderId, status) => {
    const session = await mongoose.startSession();
    session.startTransaction();
    try {
        const order = await Order.findOne({ orderId }).populate("vendorOrders").session(session);
        if (!order) throw new HTTP404Error("Order not found");

        order.status = status;

        for (const vendorOrder of order.vendorOrders) {
            vendorOrder.status = status;

            let itemStatus = status;
            if (status === ORDER_STATUS.PROCESSING.value) itemStatus = ORDER_ITEM_STATUS.PROCESSING.value;
            if (status === ORDER_STATUS.DELIVERED.value) itemStatus = ORDER_ITEM_STATUS.DELIVERED.value;
            if (status === ORDER_STATUS.CANCELLED.value) itemStatus = ORDER_ITEM_STATUS.CANCELLED.value;

            for (const item of vendorOrder.items) {
                item.status = itemStatus;
            }
            await vendorOrder.save({ session });
        }

        await order.save({ session, validateModifiedOnly: true });
        await session.commitTransaction();
        return order;
    } catch (error) {
        await session.abortTransaction();
        throw error;
    } finally {
        session.endSession();
    }
};

/**
 * Updates the vendor order status and cascades it down to its items.
 */
export const updateVendorOrderStatusService = async (orderId, vendorOrderId, status) => {
    const session = await mongoose.startSession();
    session.startTransaction();
    try {
        const vendorOrder = await VendorOrder.findById(vendorOrderId).session(session);
        if (!vendorOrder) throw new HTTP404Error("Vendor order not found");

        vendorOrder.status = status;

        let itemStatus = status;
        if (status === ORDER_STATUS.PROCESSING.value) itemStatus = ORDER_ITEM_STATUS.PROCESSING.value;
        if (status === ORDER_STATUS.DELIVERED.value) itemStatus = ORDER_ITEM_STATUS.DELIVERED.value;
        if (status === ORDER_STATUS.CANCELLED.value) itemStatus = ORDER_ITEM_STATUS.CANCELLED.value;

        for (const item of vendorOrder.items) {
            item.status = itemStatus;
        }

        await vendorOrder.save({ session });

        const order = await Order.findOne({ orderId }).populate("vendorOrders").session(session);
        if (order) {
            recomputeOrderStatus(order);
            await order.save({ session, validateModifiedOnly: true });
        }

        await session.commitTransaction();
        return vendorOrder;
    } catch (error) {
        await session.abortTransaction();
        throw error;
    } finally {
        session.endSession();
    }
};

/**
 * Updates the logistics status of a specific order item.
 */
export const updateOrderItemLogisticsStatusService = async (orderId, vendorOrderId, orderItemId, logisticsStatus) => {
    if (!mongoose.Types.ObjectId.isValid(vendorOrderId)) throw new HTTP422Error("Invalid vendor order ID format");

    const session = await mongoose.startSession();
    session.startTransaction();
    try {
        const order = await Order.findOne({ orderId }).session(session);
        if (!order) throw new HTTP404Error("Order not found");

        const vendorOrder = await VendorOrder.findById(vendorOrderId).session(session);
        if (!vendorOrder) throw new HTTP404Error("Vendor order not found");

        const orderItem = vendorOrder.items.id(orderItemId);
        if (!orderItem) throw new HTTP404Error("Order item not found");

        await transitionOrderItemStateService(orderItem, order, vendorOrder, { logisticsStatus }, session);

        await vendorOrder.save({ session });

        const orderRefetch = await Order.findOne({ orderId }).populate("vendorOrders").session(session);
        if (orderRefetch) {
            recomputeOrderStatus(orderRefetch);
            await orderRefetch.save({ session, validateModifiedOnly: true });
        }

        await session.commitTransaction();
        return vendorOrder;
    } catch (error) {
        await session.abortTransaction();
        throw error;
    } finally {
        session.endSession();
    }
};

/**
 * Updates the payment status of a specific order item.
 */
export const updateOrderItemPaymentStatusService = async (orderId, vendorOrderId, orderItemId, paymentStatus) => {
    const session = await mongoose.startSession();
    session.startTransaction();
    try {
        const order = await Order.findOne({ orderId }).session(session);
        if (!order) throw new HTTP404Error("Order not found");

        const vendorOrder = await VendorOrder.findById(vendorOrderId).session(session);
        if (!vendorOrder) throw new HTTP404Error("Vendor order not found");

        const orderItem = vendorOrder.items.id(orderItemId);
        if (!orderItem) throw new HTTP404Error("Order item not found");

        await transitionOrderItemStateService(orderItem, order, vendorOrder, { paymentStatus }, session);

        await vendorOrder.save({ session });

        const orderRefetch = await Order.findOne({ orderId }).populate("vendorOrders").session(session);
        if (orderRefetch) {
            recomputeOrderStatus(orderRefetch);
            await orderRefetch.save({ session, validateModifiedOnly: true });
        }

        await session.commitTransaction();
        return vendorOrder;
    } catch (error) {
        await session.abortTransaction();
        throw error;
    } finally {
        session.endSession();
    }
};
