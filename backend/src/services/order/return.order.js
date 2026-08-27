// return request order Item

import mongoose from "mongoose";
import { HTTP400Error, HTTP404Error, HTTP502Error } from "../../errors/httpErrors.js";
import { Order } from "../../model/order.js";
import { Product } from "../../model/product.js";
import { User } from "../../model/user.js";
import { RETURN_STATUS, PAYMENT_METHOD } from "../../utils/ORDER_STATUS.constants.js";
import { createNotificationService } from "../notification.js";
import { initiateOrderItemReturnService } from "./ship.order.js";
import { createRefundService } from "./refund.order.js";
import { REFUND_REASON } from "../../model/refund.js";
import { VendorOrder } from "../../model/vendorOrder.js";

export const requestOrderItemReturnRequestService = async ({ orderId, vendorOrderId, orderItemId, returnReason }) => {
    console.log("Requesting return for order item:", { orderId, vendorOrderId, orderItemId, returnReason });
    const vendorOrder = await VendorOrder.findById(vendorOrderId).populate("orderId");
    if (!vendorOrder) {
        throw new HTTP404Error("Vendor order not found");
    }

    const mainOrder = vendorOrder.orderId;
    if (!mainOrder) {
        throw new HTTP404Error("Order not found");
    }
    console.log("Main order found:", mainOrder._id);
    const orderItem = vendorOrder.items.id(orderItemId);
    if (!orderItem) {
        throw new HTTP404Error("Order item not found");
    }
    const returnRequest = {
        hasReturn: true,
        status: RETURN_STATUS.REQUESTED.value,
        reason: returnReason,
        requestedAt: new Date(),
    };
    orderItem.return = returnRequest;
    // No need to call save on subdocument
    await vendorOrder.save();
    await mainOrder.save({ validateModifiedOnly: true });
    await returnRequestedNotification({ orderItem, customerId: mainOrder.user, orderId: mainOrder._id });
    return orderItem;
}


export const approveOrderItemReturnRequestService = async ({ orderId, vendorOrderId, orderItemId, apporvedReason }) => {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        // Fetch vendor order directly
        let vendorOrder = await VendorOrder.findById(vendorOrderId).populate({
            path: "orderId",
            populate: { path: "customerPayments" }
        }).session(session);

        if (!vendorOrder) {
            throw new HTTP404Error("Vendor order not found");
        }

        const mainOrder = vendorOrder.orderId;
        if (!mainOrder) {
            throw new HTTP404Error("Order not found");
        }
        let orderItem = vendorOrder.items.id(orderItemId);
        if (!orderItem) {
            throw new HTTP404Error("Order item not found");
        }
        if (!orderItem.return || !orderItem.return.hasReturn) {
            throw new HTTP404Error("No return request found for this order item");
        }
        // Prevent double-approval
        if (orderItem.return.status !== RETURN_STATUS.REQUESTED.value) {
            throw new HTTP400Error("Return request has already been processed");
        }

        orderItem.return.status = RETURN_STATUS.APPROVED.value;
        orderItem.return.approvedAt = new Date();
        orderItem.return.approvedReason = apporvedReason;
        await vendorOrder.save({ session });

        // Initiate return pickup via NCM
        // Pass session so initiation happens in same transaction (atomic revert on failure)
        const success = await initiateOrderItemReturnService({ orderId, vendorOrderId, orderItemId }, session);
        console.log("Return pickup initiated successfully", success);

        if (!success) {
            throw new HTTP502Error("Failed to initiate return pickup");
        }

        // Commit transaction BEFORE notifying (notifications are external/async usually, 
        // but here we wait. If notification fails, we might not want to revert approval? 
        // Usually notification failure should not rollback business logic. 
        // So commit here.)
        await session.commitTransaction();
        session.endSession();

        // Re-fetch vendorOrder for updated state (outside session)
        vendorOrder = await VendorOrder.findById(vendorOrderId);
        orderItem = vendorOrder.items.id(orderItemId);

        // Notifications are best effort or successful logic
        try {
            await returnApprovedNotification({ orderItem, customerId: mainOrder.user, orderId: mainOrder._id });
        } catch (error) {
            console.error("Failed to send return approval notification:", error);
        }

        return orderItem;

    } catch (error) {
        await session.abortTransaction();
        session.endSession();
        throw error;
    }
}

// export const rejectOrderItemReturnRequestService = async ({ orderId, vendorOrderId, orderItemId, rejectionReason }) => {



const returnRequestedNotification = async ({ orderItem, customerId, orderId }) => {
    const product = await Product.findById(orderItem.product).populate("vendor");
    const customer = await User.findById(customerId);
    const vendor = product.vendor;
    console.log("Creating return request notification for vendor:", vendor._id, "customer:", customer._id, "order item:", orderItem._id);

    const notificationData = {

        title: `Return requested for ${orderItem.nameSnapshot} by ${customer.name}`,
        message: `Customer ${customer.name} has requested a return for the product ${orderItem.nameSnapshot}. Reason: ${orderItem.return.reason}`,
        relatedModel: "Order",
        relatedId: orderId,
        redirect: `/vendor/orders/${orderId}`,
        type: "system",
        createdForVendor: vendor._id, // vendorId to notify all vendor users
    }
    await createNotificationService(notificationData);
}

const returnApprovedNotification = async ({ orderItem, customerId, orderId }) => {
    const product = await Product.findById(orderItem.product).populate("vendor");
    const customer = await User.findById(customerId);
    const vendor = product.vendor;
    console.log("Creating return approved notification for customer:", customer._id, "order item:", orderItem._id);

    const notificationData = {
        title: `Return approved for ${orderItem.nameSnapshot}`,
        message: `Your return request for the product ${orderItem.nameSnapshot} has been approved.`,
        relatedModel: "Order",
        relatedId: orderId,
        redirect: `/customer/orders/${orderId}`,
        type: "system",
        createdForCustomer: customer._id, // customerId to notify the customer
    }
    await createNotificationService(notificationData);
}
