
import asyncHandler from "express-async-handler";
import { createOrderService, getOrderByIdService, getOrdersService, getVendorOrderByIdService, packVendorOrderService, updateOrderItemService, updateVendorOrderService, updateOrderStatusService, updateVendorOrderStatusService, updateOrderItemLogisticsStatusService, updateOrderItemPaymentStatusService } from "../services/order/index.js";
import { getRefundsByOrderService, processRefundService } from "../services/order/refund.order.js";
import { doRefundSchema } from "../validators/refundSchema.js";
import { mapIds } from "../utils/mapIds.js";
import {
    ORDER_STATUS,
    ORDER_ITEM_STATUS,
    PAYMENT_STATUS,
    LOGISTICS_STATUS,
    PAYMENT_METHOD,
    CANCELLATION_STATUS,
    RETURN_STATUS,
    EXCHANGE_STATUS
} from "../utils/ORDER_STATUS.constants.js";
import { cancelOrderService } from "../services/order/cancel.order.js";
import { User } from "../model/user.js";
import { VendorOrder } from "../model/vendorOrder.js";
import { Order } from "../model/order.js";
import { isAdmin } from "../helpers/isAdminCheckHelper.js";
import { HTTP403Error, HTTP404Error } from "../errors/httpErrors.js";
import { getOrderShippingChargesService } from "../services/order/shipping.order.js";
import { approveOrderItemReturnRequestService, requestOrderItemReturnRequestService } from "../services/order/return.order.js";

const requireVendorFulfillmentAccess = async (req, vendorOrderId) => {
    const user = await User.findById(req.userId).select("role vendor");
    if (!user) throw new HTTP403Error("Unauthorized");
    if (isAdmin(user)) return { user, vendorOrder: null };
    if (user.role !== "vendor_user" || !user.vendor) {
        throw new HTTP403Error("Only vendors can update fulfillment information.");
    }
    const vendorOrder = await VendorOrder.findById(vendorOrderId).select("vendor orderId");
    if (!vendorOrder) throw new HTTP404Error("Vendor order not found");
    if (vendorOrder.vendor.toString() !== user.vendor.toString()) {
        throw new HTTP403Error("You cannot update another vendor's order.");
    }
    return { user, vendorOrder };
};

const requireCustomerOrderAccess = async (req, orderId) => {
    const user = await User.findById(req.userId).select("role");
    if (!user) throw new HTTP403Error("Unauthorized");
    if (isAdmin(user)) return;
    if (user.role === "vendor_user") {
        throw new HTTP403Error("Vendors cannot create customer return requests.");
    }
    const order = await Order.exists({ orderId, user: user._id });
    if (!order) throw new HTTP404Error("Order not found");
};


export const createOrder = asyncHandler(async (req, res) => {
    const reqBody = { userId: req.userId, ...req.body };

    const data = await createOrderService(reqBody);
    res.json({ success: true, message: 'Order created successfully.', data: mapIds(data) });
});


export const getOrders = asyncHandler(async (req, res) => {
    const {
        page,
        pageSize,
        sortOrder,
        orderStatus,
        paymentStatus,
        logisticsStatus,
        search,
        searchTerm,
        product,
    } = req.query;

    const user = await User.findById(req.userId);
    if (!user) throw new HTTP403Error("Unauthorized");

    // Prepare params for service
    const params = {
        page: page ? parseInt(page, 10) : 1,
        pageSize: pageSize ? parseInt(pageSize, 10) : 10,
        sortOrder: sortOrder || "desc",
        customerId: null,
        vendorId: null,
        productId: product || null,
        orderStatus: orderStatus || null,
        paymentStatus: paymentStatus || null,
        logisticsStatus: logisticsStatus || null,
        search: searchTerm || search || "",
        isVendorUser: false,
    };

    // Roles, not a caller-controlled portal header, determine data scope.
    if (user.role === "vendor_user") {
        params.isVendorUser = true;
        params.vendorId = user.vendor;
    } else if (!isAdmin(user)) {
        params.customerId = user._id; // normal user sees their own orders
    }
    //  else if (portalHeader === 'ADMIN_PORTAL') {
    //     // admin sees everything
    // }
    console.log("Order query params:", params); // Debug log for incoming query parameters
    const result = await getOrdersService(params);

    res.json({
        success: true,
        message: "Orders fetched successfully.",
        data: mapIds(result.orders),
        pagination: result.pagination,
    });
});
export const getOrderById = asyncHandler(async (req, res) => {
    const { orderId } = req.params;
    const user = await User.findById(req.userId);
    if (!user) throw new HTTP403Error("Unauthorized");

    let result;

    if (user.role === "vendor_user") {
        // Vendor should only see their vendorOrder
        const vendorId = user.vendor;
        result = await getVendorOrderByIdService(orderId, vendorId);
    } else {
        // Customers can only read their own orders; admins retain full access.
        result = await getOrderByIdService(orderId, {
            customerId: isAdmin(user) ? null : user._id,
        });
    }

    res.json({
        success: true,
        message: "Order fetched successfully.",
        data: mapIds(result),
    });
});


const CONSTANTS_MAP = {
    order_status: ORDER_STATUS,
    order_item_status: ORDER_ITEM_STATUS,
    payment_status: PAYMENT_STATUS,
    logistics_status: LOGISTICS_STATUS,
    payment_method: PAYMENT_METHOD,
    cancellation_status: CANCELLATION_STATUS,
    return_status: RETURN_STATUS,
    exchange_status: EXCHANGE_STATUS
};

export const getOrderShippingCharges = asyncHandler(async (req, res) => {
    const { provinceId, districtId, municipalityId, areaId, landmark, items } = req.query;
    let scopedItems = null;
    if (items) {
        try {
            scopedItems = JSON.parse(items);
        } catch {
            scopedItems = null;
        }
    }
    const data = await getOrderShippingChargesService(req.userId, {
        provinceId,
        districtId,
        municipalityId,
        areaId,
        landmark,
        items: scopedItems,
    });
    res.json({
        success: true,
        message: `Shipping Cost fetched successfully`,
        data
    });
});


export const getOrderConstants = asyncHandler(async (req, res) => {
    const { type } = req.params;

    const constantType = type?.toLowerCase();
    const data = CONSTANTS_MAP[constantType];

    if (!data) {
        return res.status(400).json({
            success: false,
            message: `Invalid constant type '${type}'. Valid types are: ${Object.keys(CONSTANTS_MAP).join(', ')}`
        });
    }

    res.json({
        success: true,
        message: `${type} constants fetched successfully.`,
        data
    });
});

export const updateVendorOrderStatus = asyncHandler(async (req, res) => {
    const { orderId, vendorOrderId } = req.params;
    const reqBody = req.body;
    const result = await updateVendorOrderService(orderId, vendorOrderId, reqBody);
    res.json({
        success: true,
        message: "Vendor order updated successfully.",
        data: mapIds(result)
    });
})

export const updateOrderItemStatus = asyncHandler(async (req, res) => {
    const { orderId } = req.params;
    const reqBody = { orderId, ...req.body };

    const result = await updateOrderItemService(reqBody);

    res.json({
        success: true,
        message: "Order item updated successfully.",
        data: mapIds(result)
    });
});


export const packVendorOrder = asyncHandler(async (req, res) => {
    const { vendorOrderId } = req.params;
    await requireVendorFulfillmentAccess(req, vendorOrderId);

    const result = await packVendorOrderService(vendorOrderId);

    res.json({
        success: true,
        message: "Vendor Order item packed successfully.",
        data: mapIds(result)
    });
});


// order.controller.js
export const cancelOrder = asyncHandler(async (req, res) => {
    const { orderId } = req.params;

    const reqUserId = req.userId;
    const result = await cancelOrderService(orderId, reqUserId);
    res.json({
        success: true,
        message: "Order cancelled updated successfully.",
        data: mapIds(result)
    })

});


//get refunds for order
export const getRefundsByOrder = asyncHandler(async (req, res) => {
    const { orderId } = req.params;
    const user = await User.findById(req.userId).select("role");
    if (!user) throw new HTTP403Error("Unauthorized");
    if (!isAdmin(user)) await requireCustomerOrderAccess(req, orderId);

    const refunds = await getRefundsByOrderService(orderId);

    res.json({
        success: true,
        message: "Refunds fetched successfully.",
        data: refunds
    });
});

export const requestOrderItemReturnRequest = asyncHandler(async (req, res) => {
    const { orderId, vendorOrderId, orderItemId } = req.params;
    const { returnReason } = req.body;
    await requireCustomerOrderAccess(req, orderId);
    const result = await requestOrderItemReturnRequestService({ orderId, vendorOrderId, orderItemId, returnReason });
    res.json({
        success: true,
        message: "Return requested successfully.",
        data: mapIds(result)
    });
});

export const approveReturnRequest = asyncHandler(async (req, res) => {
    const { orderId, vendorOrderId, orderItemId } = req.params;
    const { apporvedReason } = req.body;
    await requireVendorFulfillmentAccess(req, vendorOrderId);
    const result = await approveOrderItemReturnRequestService({ orderId, vendorOrderId, orderItemId, apporvedReason });
    res.json({
        success: true,
        message: "Return request approved successfully.",
        data: mapIds(result)
    });
});

export const processOrderRefund = asyncHandler(async (req, res) => {
    const { refundId } = req.params;

    const user = await User.findById(req.userId).select("role");
    if (!isAdmin(user)) throw new HTTP403Error("Only admins can process refunds.");
    // Validate request body with refundId from params
    const validatedData = doRefundSchema.parse({
        refundId,
        ...req.body
    });

    const result = await processRefundService(validatedData, req.userId);

    res.json({
        success: true,
        message: "Refund processed successfully.",
        data: result
    });
});

export const updateOrderStatus = asyncHandler(async (req, res) => {
    const { orderId } = req.params;
    const { status } = req.body;
    const result = await updateOrderStatusService(orderId, status);
    res.json({
        success: true,
        message: "Order status updated successfully.",
        data: mapIds(result)
    });
});

export const updateVendorOrderStatusV2 = asyncHandler(async (req, res) => {
    const { orderId, vendorOrderId } = req.params;
    const { status } = req.body;
    await requireVendorFulfillmentAccess(req, vendorOrderId);
    const result = await updateVendorOrderStatusService(orderId, vendorOrderId, status);
    res.json({
        success: true,
        message: "Vendor order status updated successfully.",
        data: mapIds(result)
    });
});

export const updateOrderItemLogisticsStatus = asyncHandler(async (req, res) => {
    const { orderId, vendorOrderId, orderItemId } = req.params;
    const { logisticsStatus } = req.body;
    await requireVendorFulfillmentAccess(req, vendorOrderId);
    const result = await updateOrderItemLogisticsStatusService(orderId, vendorOrderId, orderItemId, logisticsStatus);
    res.json({
        success: true,
        message: "Order item logistics status updated successfully.",
        data: mapIds(result)
    });
});

export const updateOrderItemPaymentStatus = asyncHandler(async (req, res) => {
    const { orderId, vendorOrderId, orderItemId } = req.params;
    const { paymentStatus } = req.body;
    const user = await User.findById(req.userId);
    if (!isAdmin(user)) throw new HTTP403Error("Only admins can update payment status.");
    const result = await updateOrderItemPaymentStatusService(orderId, vendorOrderId, orderItemId, paymentStatus);
    res.json({
        success: true,
        message: "Order item payment status updated successfully.",
        data: mapIds(result)
    });
});
