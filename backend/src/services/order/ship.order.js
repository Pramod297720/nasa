// services/order/vendorOrder.service.js
import { createNcmOrder, createNcmOrderRecord, getNcmOrderDetails, returnNcmOrder } from "../NCM/ncm.service.js";
import { VendorOrder } from "../../model/vendorOrder.js";
import { Order } from "../../model/order.js";
import { LOGISTICS_STATUS, ORDER_STATUS, PAYMENT_METHOD, RETURN_STATUS } from "../../utils/ORDER_STATUS.constants.js";
import { deriveOrderStatus, deriveOrderStatusFromOrderId } from "./helpers.order.js";
import { HTTP400Error, HTTP404Error, HTTP422Error, HTTP429Error, HTTP502Error } from "../../errors/httpErrors.js";
import { createRefundService } from "./refund.order.js";
import { REFUND_REASON } from "../../model/refund.js";
import mongoose from "mongoose";
import { NcmOrder } from "../../model/ncmOrder.js";
import { transitionOrderItemStateService } from "./update.order.js";
import { getBranchFromAddress } from "../logistics/routing.service.js";
import { calculateNcmCodAmount } from "../paymentAmount.js";

const NASA_WAREHOUSE_BRANCH_NAME = process.env.NASA_BRANCH_NAME || "POKHARA";

// Mock function for COD Ticket creation
export const mockCODTICKET = (bankAccountNumber, name, amount) => {
    console.log(`[MOCK] Creating COD Ticket: Account: ${bankAccountNumber}, Name: ${name}, Amount: ${amount}`);
};

export const requireBranchCode = (branchCode, message) => {
    if (!branchCode) throw new HTTP400Error(message);
    return branchCode;
};

// ----------------- Pack Vendor Order -----------------
export const packVendorOrderService = async (vendorOrderId) => {
    const vendorOrder = await VendorOrder.findById(vendorOrderId)
        .populate([
            { path: "vendor" },
            {
                path: "orderId",
                populate: [
                    "shippingAddress.province",
                    "shippingAddress.district",
                    "shippingAddress.municipality",
                    "customerPayments"
                ]
            },
            { path: "items.product" }
        ]);

    if (!vendorOrder) throw new HTTP404Error("Vendor order not found");
    const mainOrder = vendorOrder.orderId;
    if (!mainOrder) throw new HTTP404Error("Main order not found");
    if (mainOrder.status === ORDER_STATUS.CANCELLED.value) throw new HTTP422Error("Cannot pack a cancelled order");

    const packageName = vendorOrder.items.map(i => i.nameSnapshot).join(", ").replace(/[^\x20-\x7E]/g, "").trim().slice(0, 255);
    if (!vendorOrder.vendor?.physicalAddress) {
        throw new HTTP400Error("Vendor origin address is required before shipment creation.");
    }
    const originRoute = await getBranchFromAddress(vendorOrder.vendor.physicalAddress);
    requireBranchCode(originRoute.branchCode, "No courier branch is available for the vendor origin address.");
    const destinationBranchCode = requireBranchCode(
        mainOrder.logistics?.destinationBranchCode,
        "No delivery branch is available for this order location.",
    );

    // Determine payment method from the first customer payment
    const primaryPayment = mainOrder.customerPayments?.[0];
    const paymentMethod = primaryPayment?.method;
    if (!paymentMethod) throw new HTTP422Error("Order payment method is missing");

    // NCM uses rupees. Prepaid ConnectIPS orders must never be collected again.
    const codCharge = calculateNcmCodAmount({
        paymentMethod,
        items: vendorOrder.items,
        shippingCharges: vendorOrder.shippingCharges,
    });
    const weightKg = vendorOrder.items.reduce((sum, item) => {
        const itemWeight = item.product?.weight || 0;
        return sum + (itemWeight * item.quantity);
    }, 0) || 1;

    const ncmOrderData = {
        name: mainOrder.shippingAddress?.fullName || "",
        phone: mainOrder.shippingAddress?.phone || "",
        address: mainOrder.shippingAddress?.landmark,
        codCharge,
        fromBranch: originRoute.branchCode,
        toBranch: destinationBranchCode,
        deliveryType: vendorOrder.logisticsInfo?.deliveryType || "Door2Door",
        weightKg,
        packageName,
        vrefId: `${mainOrder.orderId}`,
        instruction: vendorOrder.logisticsInfo?.instruction || "",
    };

    const response = await createNcmOrder(ncmOrderData);
    if (!response?.orderid) throw new HTTP502Error("NCM order creation failed");

    await createNcmOrderRecord({
        ncmOrderId: response.orderid,
        mainOrderId: mainOrder._id,
        vendorOrderId: vendorOrder._id,
        orderItemId: null,
        status: "created",
        type: "DELIVERY",
    });

    vendorOrder.logisticsInfo = {
        ...vendorOrder.logisticsInfo,
        ncmOrderId: response.orderid,
        ncmCreatedAt: new Date(),
        ncmResponse: {
            message: response.Message,
            deliveryCharge: response.delivery_charge,
            deliveryType: response.delivery_type,
        },
    };

    for (const item of vendorOrder.items) {
        await transitionOrderItemStateService(
            item,
            mainOrder,
            vendorOrder,
            { logisticsStatus: LOGISTICS_STATUS.PACKED.value },
            null
        );
    }
    await vendorOrder.save();

    mainOrder.status = await deriveOrderStatusFromOrderId(mainOrder._id);
    await mainOrder.save({ validateModifiedOnly: true });

    return { success: true, ncmOrderId: response.orderid };
};

// ----------------- Initiate Item Return -----------------
export const initiateOrderItemReturnService = async ({ orderId, vendorOrderId, orderItemId }, existingSession = null) => {
    const session = existingSession || await mongoose.startSession();
    if (!existingSession) session.startTransaction();

    try {
        const vendorOrder = await VendorOrder.findById(vendorOrderId).populate("vendor").populate({
            path: "orderId",
            populate: "shippingAddress.province shippingAddress.district shippingAddress.municipality"
        }).session(session);
        if (!vendorOrder) throw new HTTP404Error("Vendor order not found");

        const mainOrder = await Order.findById(vendorOrder.orderId).session(session);
        if (!mainOrder) throw new HTTP404Error("Main order not found");

        const orderItem = vendorOrder.items.id(orderItemId);
        if (!orderItem) throw new HTTP404Error("Order item not found");
        if (!orderItem.return?.hasReturn || orderItem.return.status !== RETURN_STATUS.APPROVED.value)
            throw new HTTP422Error("Return must be approved before initiating pickup");

        const logisticsInfo = {
            name: mainOrder.shippingAddress?.fullName || "",
            phone: mainOrder.shippingAddress?.phone || "",
            address: mainOrder.shippingAddress?.landmark,
            codCharge: 0,
            fromBranch: requireBranchCode(
                mainOrder.logistics?.destinationBranchCode,
                "No delivery branch is available for this order location.",
            ),
            toBranch: NASA_WAREHOUSE_BRANCH_NAME,
            deliveryType: "Door2Door",
            weightKg: 1,
            packageName: orderItem.nameSnapshot || "",
            vrefId: `Return-${mainOrder.orderId}`,
            instruction: "Return to warehouse",
        };
        const ncmOrderRecord = await NcmOrder.findOne({ mainOrderId: mainOrder._id, vendorOrderId: vendorOrder._id, type: "DELIVERY" });
        if (!ncmOrderRecord) throw new HTTP404Error("Original NCM delivery order not found");

        const ncmDetails = await getNcmOrderDetails(ncmOrderRecord.ncmOrderId);
        const currentNcmStatus = ncmDetails?.order?.status?.toLowerCase();

        // Allowed statuses for returnNcmOrder: Arrived (order_arrived), Pickup Complete (pickup_completed), Returned to Warehouse (returned)
        const allowedReturnStatuses = ["order_arrived", "pickup_completed", "returned"];

        let response;
        if (allowedReturnStatuses.includes(currentNcmStatus)) {
            response = await returnNcmOrder({ orderid: ncmOrderRecord.ncmOrderId, comment: "Return to warehouse" });
        } else {
            response = await createNcmOrder(logisticsInfo);
        }

        if (!response?.orderid) throw new HTTP502Error("NCM return order action failed");

        await createNcmOrderRecord({
            ncmOrderId: response.orderid,
            mainOrderId: mainOrder._id,
            vendorOrderId,
            orderItemId,
            status: "created",
            type: "RETURN",
        });

        orderItem.return.logisticsInfo = {
            ...logisticsInfo,
            ncmOrderId: response.orderid,
            ncmCreatedAt: new Date(),
            ncmResponse: {
                message: response.Message,
                deliveryCharge: response.delivery_charge,
                deliveryType: response.delivery_type,
            },
        };

        await vendorOrder.save({ session });
        await createRefundService(orderItemId, session, REFUND_REASON.RETURN);

        if (!existingSession) {
            await session.commitTransaction();
            session.endSession();
        }
        return true;

    } catch (error) {
        if (!existingSession) {
            await session.abortTransaction();
            session.endSession();
        }
        console.error("Error initiating return:", error);
        if (existingSession) throw error;
        return false;
    }
};
