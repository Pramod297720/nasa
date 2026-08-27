import express from "express";
import { isAuth } from "../middleware/isAuth.js";
import { requireAuth, requireOrderOwner, requireVendorOrderOwner } from "../middleware/authorization.js";
import {
    createOrder,
    getOrderById,
    getOrders,
    getOrderConstants,
    updateOrderItemStatus,
    cancelOrder,
    getRefundsByOrder,
    processOrderRefund,
    getOrderShippingCharges,
    packVendorOrder,
    requestOrderItemReturnRequest,
    approveReturnRequest,
    updateOrderStatus,
    updateVendorOrderStatusV2,
    updateOrderItemLogisticsStatus,
    updateOrderItemPaymentStatus
    // cancelOrderItem
} from "../controllers/order.js";
import { createOrderPaymentService, verifyOrderPaymentService } from "../services/payment.js";

const router = express.Router();


router.get('/shipping-charges', isAuth, getOrderShippingCharges);

// Constants
router.get('/constants/:type', getOrderConstants);

// Payment verification (no param)
router.patch('/payments/verify', isAuth, verifyOrderPaymentService);


router.post('/vendor-orders/:vendorOrderId/pack', requireAuth, requireVendorOrderOwner, packVendorOrder);

// Orders (root)
router.post('/', isAuth, createOrder);
router.get('/', isAuth, getOrders);

// Order-specific routes (more specific paths first)
router.post('/:orderId/payments', requireAuth, requireOrderOwner, createOrderPaymentService);


router.patch('/:orderId/cancel', isAuth, cancelOrder);
router.get('/:orderId/refunds', requireAuth, requireOrderOwner, getRefundsByOrder);
router.patch('/:orderId/refunds/:refundId', isAuth, processOrderRefund);

router.post('/:orderId/vendor-orders/:vendorOrderId/:orderItemId/request-return', requireAuth, requireOrderOwner, requestOrderItemReturnRequest);
router.post('/:orderId/vendor-orders/:vendorOrderId/:orderItemId/return-request/approve', requireAuth, requireVendorOrderOwner, approveReturnRequest);
// router.post('/:orderId/vendor-orders/:vendorOrderId/:orderItemId/return-request/reject', isAuth, rejectReturnRequest);
// router.post('/:orderId/vendor-orders/:vendorOrderId/:orderItemId/return-request/pickup', isAuth, pickupReturnRequest);
// router.post('/:orderId/vendor-orders/:vendorOrderId/:orderItemId/return-request/receive', isAuth, receiveReturnRequest);
// router.post('/:orderId/vendor-orders/:vendorOrderId/:orderItemId/return-request/refund', isAuth, refundReturnRequest);
router.patch('/:orderId/status', isAuth, updateOrderStatus);
router.patch('/:orderId/vendor-orders/:vendorOrderId/status', requireAuth, requireVendorOrderOwner, updateVendorOrderStatusV2);
router.patch('/:orderId/vendor-orders/:vendorOrderId/order-items/:orderItemId/logistics-status', requireAuth, requireVendorOrderOwner, updateOrderItemLogisticsStatus);
router.patch('/:orderId/vendor-orders/:vendorOrderId/order-items/:orderItemId/payment-status', isAuth, updateOrderItemPaymentStatus);

// Generic orderId route (MUST be last to prevent clashes)
router.get('/:orderId', isAuth, getOrderById);

export default router;
