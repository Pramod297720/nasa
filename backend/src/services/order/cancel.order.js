import mongoose from "mongoose";
import { getSystemUserId } from "../../config/systemUser.js";
import { HTTP400Error, HTTP403Error, HTTP404Error } from "../../errors/httpErrors.js";
import { Order } from "../../model/order.js";
import { VendorOrder } from "../../model/vendorOrder.js";
import { Product } from "../../model/product.js";
import { StockAdjustment } from "../../model/stockAdjustment.js";
import { User } from "../../model/user.js";
import {
    ORDER_STATUS,
    PAYMENT_STATUS,
    CANCELLATION_STATUS,
    PAYMENT_METHOD
} from "../../utils/ORDER_STATUS.constants.js";
import { getDerivedItemStatus, deriveOrderStatus } from "./helpers.order.js";
import { createRefundService, createFullOrderRefundService } from "./refund.order.js";
import { returnNcmOrder, addNcmOrderComment } from "../NCM/ncm.service.js";
import { transitionOrderItemStateService } from "./update.order.js";
import { NcmOrder } from "../../model/ncmOrder.js";


const checkOrderPermission = async (order, reqUserId) => {
    const user = await User.findById(reqUserId);
    if (!user) throw new HTTP404Error("User not found");

    const isOwner = order.user.toString() === reqUserId.toString();
    const isAdmin = ["admin", "super_admin"].includes(user.role);

    if (!isOwner && !isAdmin) {
        throw new HTTP403Error("You do not have permission to cancel this order");
    }

    return user;
};

export const cancelOrderService = async (orderId, reqUserId) => {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        const order = await Order.findOne({ orderId: orderId })
            .populate({
                path: "vendorOrders",
                populate: [
                    { path: "items.product", populate: { path: "vendor" } },
                    { path: "items.vendor" }
                ]
            })
            .populate("customerPayments")
            .session(session);
        if (!order) throw new HTTP404Error("Order not found");

        await checkOrderPermission(order, reqUserId);

        if (
            [ORDER_STATUS.DELIVERED.value, ORDER_STATUS.COMPLETED.value]
                .includes(order.status)
        ) {
            throw new HTTP400Error("Order cannot be cancelled at this stage");
        }

        let hasCancellableItems = false;

        // Iterate through vendorOrders and their items
        for (const vendorOrder of order.vendorOrders || []) {
            for (const item of vendorOrder.items || []) {
                const derivedStatus = getDerivedItemStatus(item);

                if (["delivered", "completed", "cancelled"].includes(derivedStatus)) {
                    continue; // skip delivered/cancelled items
                }

                hasCancellableItems = true;

                // Let the universal state machine handle the state mutation and its side effects 
                // such as NCM cancellation, restocking, and refunds.
                await transitionOrderItemStateService(
                    item,
                    order,
                    vendorOrder,
                    {
                        cancellation: {
                            requested: true,
                            status: CANCELLATION_STATUS.COMPLETED.value,
                            reason: "Order cancelled by user"
                        }
                    },
                    session,
                    reqUserId
                );
            }
            // Save vendor order after its items and statuses have been updated
            await vendorOrder.save({ session });
        }

        if (!hasCancellableItems) {
            throw new HTTP400Error("No cancellable items in this order");
        }

        // update order status
        const allItems = order.vendorOrders?.flatMap((vo) => vo.items || []) || [];
        order.status = deriveOrderStatus(allItems);
        await order.save({ session, validateModifiedOnly: true });

        // Add NCM Comments for all related NcmOrders - We keep this bulk 
        // comment update in the top level service to ensure all NCM tracking orders 
        // linked to the main order are notified.
        const ncmOrders = await NcmOrder.find({ mainOrderId: order._id }).session(session);
        for (const ncmOrder of ncmOrders) {
            try {
                await addNcmOrderComment({
                    orderid: ncmOrder.ncmOrderId,
                    comments: "cancel the order"
                });
            } catch (ncmCommentError) {
                console.error(`Failed to add NCM comment for ncmOrderId ${ncmOrder.ncmOrderId}:`, ncmCommentError);
                throw new HTTP400Error(`Cancellation failed: Could not update NCM status for order ${ncmOrder.ncmOrderId}`);
            }
        }
        await session.commitTransaction();

        return order;
    } catch (err) {
        await session.abortTransaction();
        throw err;
    } finally {
        session.endSession();
    }
};
/**
 * Restocks items and creates system adjustment records.
 * Can be used by cancel.order.js and update.order.js
 */
export const restockAndAdjustStock = async (stockByVendor, reqUserId, session) => {
    for (const [vendorId, items] of Object.entries(stockByVendor)) {

        const adjustmentItems = [];

        for (const item of items) {
            const product = await Product.findById(item.product).session(session);
            if (!product) continue;

            if (item.variant) {
                const variant = product.variants.find(
                    v => v._id.toString() === item.variant.toString()
                );
                if (!variant) continue;

                variant.quantity += item.quantity;
                adjustmentItems.push({
                    product: product._id,
                    variant: variant._id,
                    quantity: item.quantity
                });
            } else {
                product.quantity += item.quantity;
                adjustmentItems.push({
                    product: product._id,
                    quantity: item.quantity
                });
            }

            await product.save({ session });
        }

        if (adjustmentItems.length) {
            const adjustment = new StockAdjustment({
                adjustmentType: "addition",
                adjustmentReason: `Order cancelled/returned by user ${reqUserId || 'System'}`,
                note: "Auto restock due to order item state change",
                vendor: mongoose.Types.ObjectId.createFromHexString(vendorId),
                items: adjustmentItems,
                createdBy: (() => {
                    try {
                        return getSystemUserId();
                    } catch {
                        return reqUserId || undefined;
                    }
                })()
            });

            await adjustment.save({ session });
        }
    }
};
