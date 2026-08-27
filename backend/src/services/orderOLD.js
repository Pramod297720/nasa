// services/order
import { User } from "../model/user.js";
import { Cart } from "../model/cart.js";
import { Product } from "../model/product.js";
import { Order } from "../model/order.js";
import { StockAdjustment } from "../model/stockAdjustment.js";
import { HTTP400Error, HTTP401Error, HTTP404Error, HTTP422Error } from "../errors/httpErrors.js";
import { minimalOrderSchema } from "../validators/orderSchema.js";
import { ORDER_STATUS } from "../utils/constants.js";

import { getSystemUserId } from "../config/systemUser.js";
import mongoose from "mongoose";


// ============================================================================
// STATE TRANSITION MAPS
// ============================================================================

/**
 * Order Status Transitions
 * pending → confirmed → packed → shipped → in_transit → delivered → completed
 * Cancellation allowed ONLY before shipped
 */
const ORDER_STATUS_TRANSITIONS = {
    pending: ["confirmed", "cancelled"],
    confirmed: ["packed", "cancelled"],
    packed: ["shipped", "cancelled"],
    shipped: ["in_transit"],
    in_transit: ["delivered"],
    delivered: ["completed"],
    cancelled: [], // terminal state
    completed: [], // terminal state
};

/**
 * Payment Status Transitions
 */
const PAYMENT_STATUS_TRANSITIONS = {
    pending: ["completed", "failed"],
    failed: ["pending"], // retry allowed
    completed: ["refunded", "partially_refunded"],
    partially_refunded: ["refunded"],
    refunded: [], // terminal state
};

/**
 * Return Status Transitions
 */
const RETURN_STATUS_TRANSITIONS = {
    requested: ["approved", "rejected"],
    approved: ["picked_up"],
    picked_up: ["in_transit"],
    in_transit: ["received"],
    received: ["refunded"],
    refunded: [], // terminal state
    rejected: [], // terminal state
};

/**
 * Exchange Status Transitions
 */
const EXCHANGE_STATUS_TRANSITIONS = {
    requested: ["approved", "rejected"],
    approved: ["replacement_shipped"],
    replacement_shipped: ["replacement_delivered"],
    replacement_delivered: ["completed"],
    completed: [], // terminal state
    rejected: [], // terminal state
};

/**
 * Order Item Status Transitions
 */
const ORDER_ITEM_STATUS_TRANSITIONS = {
    pending: ["confirmed", "cancelled"],
    confirmed: ["packed", "cancelled"],
    packed: ["shipped", "cancelled"],
    shipped: ["in_transit"],
    in_transit: ["delivered"],
    delivered: ["completed", "return_requested", "exchange_requested"],
    completed: [],
    cancelled: [],
    return_requested: ["return_approved", "return_rejected"],
    return_approved: [],
    return_rejected: [],
    exchange_requested: ["exchange_approved", "exchange_rejected"],
    exchange_approved: [],
    exchange_rejected: [],
};

// ============================================================================
// VALIDATION HELPERS
// ============================================================================

/**
 * Validates if a status transition is allowed
 */
const validateStatusTransition = (transitionMap, currentStatus, newStatus, statusType = "Status") => {
    const allowedTransitions = transitionMap[currentStatus];
    if (!allowedTransitions) {
        throw new HTTP400Error(`Invalid current ${statusType}: ${currentStatus}`);
    }
    if (!allowedTransitions.includes(newStatus)) {
        throw new HTTP400Error(
            `Invalid ${statusType} transition: ${currentStatus} → ${newStatus}. Allowed: [${allowedTransitions.join(", ")}]`
        );
    }
};

/**
 * Find order by ID with optional session
 */
const findOrderById = async (orderId, session = null) => {
    const query = Order.findById(orderId).populate("items.product");
    if (session) query.session(session);
    const order = await query;
    if (!order) {
        throw new HTTP404Error("Order not found");
    }
    return order;
};

/**
 * Find specific item in order
 */
const findOrderItem = (order, itemId) => {
    const item = order.items.find((i) => i._id.toString() === itemId.toString());
    if (!item) {
        throw new HTTP404Error("Order item not found");
    }
    return item;
};

/**
 * Generate a unique 8-character order ID using [A-Za-z0-9]
 * @param {ClientSession} session - MongoDB session for uniqueness check
 * @returns {Promise<string>} - Unique order ID
 */
const createOrderId = async (session = null) => {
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
 * Get orders with pagination, filtering, sorting, and search
 * @param {Object} options - Query options
 * @param {number} options.page - Page number (default: 1)
 * @param {number} options.pageSize - Items per page (default: 10)
 * @param {string} options.sortOrder - Sort order: 'asc' or 'desc' (default: 'desc')
 * @param {string} options.vendor - Filter by vendor ID
 * @param {string} options.customer - Filter by customer/user ID
 * @param {string} options.product - Filter by product ID
 * @param {string} options.orderStatus - Filter by order status
 * @param {string} options.paymentStatus - Filter by payment status
 * @param {string} options.logisticsStatus - Filter by logistics/delivery status
 * @param {string} options.search - Search by customer name, phone, or orderId
 * @returns {Promise<Object>} - Paginated orders with metadata
 */
export const getOrdersService = async ({
    page = 1,
    pageSize = 10,
    sortOrder = "desc",
    vendor,
    customer,
    product,
    orderStatus,
    paymentStatus,
    logisticsStatus,
    search,
} = {}) => {
    const query = {};
    const pipeline = [];

    // Build base match conditions
    if (customer) {
        query.user = mongoose.Types.ObjectId.createFromHexString(customer);
    }

    if (orderStatus) {
        query.status = orderStatus;
    }

    if (paymentStatus) {
        query["payment.status"] = paymentStatus;
    }

    // Logistics status maps to specific order statuses
    if (logisticsStatus) {
        const logisticsStatuses = ["shipped", "in_transit", "delivered"];
        if (logisticsStatuses.includes(logisticsStatus)) {
            query.status = logisticsStatus;
        }
    }

    // Filter by product (orders containing a specific product)
    if (product) {
        query["items.product"] = mongoose.Types.ObjectId.createFromHexString(product);
    }

    // Search functionality - needs aggregation for user lookup
    if (search || vendor) {
        // Start aggregation pipeline
        pipeline.push({
            $lookup: {
                from: "users",
                localField: "user",
                foreignField: "_id",
                as: "userDetails",
            },
        });

        pipeline.push({
            $unwind: {
                path: "$userDetails",
                preserveNullAndEmptyArrays: true,
            },
        });

        // For vendor filter, we need to look up products
        if (vendor) {
            pipeline.push({
                $lookup: {
                    from: "products",
                    localField: "items.product",
                    foreignField: "_id",
                    as: "productDetails",
                },
            });
        }

        // Build match conditions
        const matchConditions = { ...query };

        if (search) {
            const searchRegex = { $regex: search, $options: "i" };
            matchConditions.$or = [
                { orderId: searchRegex },
                { "userDetails.fullName": searchRegex },
                { "userDetails.firstName": searchRegex },
                { "userDetails.lastName": searchRegex },
                { "userDetails.phone": searchRegex },
                { "shippingAddress.fullName": searchRegex },
                { "shippingAddress.phone": searchRegex },
            ];
        }

        if (vendor) {
            matchConditions["productDetails.vendor"] = mongoose.Types.ObjectId.createFromHexString(vendor);
        }

        pipeline.push({ $match: matchConditions });

        // Sort by orderedAt
        pipeline.push({
            $sort: { orderedAt: sortOrder === "asc" ? 1 : -1 },
        });

        // Get total count before pagination
        const countPipeline = [...pipeline, { $count: "total" }];
        const countResult = await Order.aggregate(countPipeline);
        const totalOrders = countResult[0]?.total || 0;

        // Add pagination
        const skip = (page - 1) * pageSize;
        pipeline.push({ $skip: skip }, { $limit: pageSize });

        // Populate items.product
        pipeline.push({
            $lookup: {
                from: "products",
                let: { productId: "$items.product" },
                pipeline: [
                    { $match: { $expr: { $in: ["$_id", "$$productId"] } } },
                    { $project: { name: 1, price: 1 } } // Only include name & price
                ],
                as: "populatedProducts",
            },
        });

        // Project to clean up response
        pipeline.push({
            $project: {
                productDetails: 0, // Remove temporary lookup field
            },
        });

        const orders = await Order.aggregate(pipeline);

        return {
            orders,
            pagination: {
                currentPage: page,
                pageSize,
                totalOrders,
                totalPages: Math.ceil(totalOrders / pageSize),
                hasNextPage: page < Math.ceil(totalOrders / pageSize),
                hasPrevPage: page > 1,
            },
        };
    }

    // Simple query without aggregation (no search or vendor filter)
    const skip = (page - 1) * pageSize;
    const sortDirection = sortOrder === "asc" ? 1 : -1;

    const [orders, totalOrders] = await Promise.all([
        Order.find(query)
            .populate("user", "fullName firstName lastName email phone")
            .populate("items.product", "name sku images vendor")
            .sort({ orderedAt: sortDirection })
            .skip(skip)
            .limit(pageSize)
            .lean(),
        Order.countDocuments(query),
    ]);

    return {
        orders,
        pagination: {
            currentPage: page,
            pageSize,
            totalOrders,
            totalPages: Math.ceil(totalOrders / pageSize),
            hasNextPage: page < Math.ceil(totalOrders / pageSize),
            hasPrevPage: page > 1,
        },
    };
};


/**
 * Create order using cart - ALL operations in ONE transaction
 * 
 * Flow:
 * 1. Validate cart
 * 2. Validate stock availability
 * 3. Deduct stock & create adjustment records
 * 4. Create order
 * 5. Clear cart
 * 6. Commit (or abort on any failure - MongoDB auto-reverts)
 */
export const createOrderService = async (reqBody) => {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        const reqUserId = reqBody.userId;
        if (!reqUserId) {
            throw new HTTP401Error("User ID is required");
        }

        // STEP 1: Fetch and validate cart (WITH session)
        const cart = await Cart.findOne({ user: reqUserId })
            .populate("items.product")
            .session(session);

        if (!cart || !cart.items || cart.items.length === 0) {
            throw new HTTP404Error("Cart is empty or not found");
        }

        // Validate request body
        const parseResult = minimalOrderSchema.safeParse(reqBody);
        if (!parseResult.success) {
            throw new HTTP422Error("Order validation failed", parseResult.error.errors);
        }
        const validated = parseResult.data;

        // STEP 2: Validate stock availability for ALL items (WITH session)
        for (const item of cart.items) {
            const product = await Product.findById(item.product._id).session(session);
            if (!product) {
                throw new HTTP404Error(`Product not found: ${item.product.name}`);
            }

            if (item.variant) {
                const variant = product.variants?.find(
                    (v) => v._id.toString() === item.variant.toString()
                );
                if (!variant) {
                    throw new HTTP404Error(`Variant not found for product ${product.name}`);
                }
                if (variant.quantity < item.quantity) {
                    throw new HTTP400Error(`Insufficient stock for variant ${variant.name} of ${product.name}`);
                }
            } else {
                if (product.quantity < item.quantity) {
                    throw new HTTP400Error(`Insufficient stock for product ${product.name}`);
                }
            }
        }

        // STEP 3: Deduct stock & create adjustment records (WITH session)
        // Group items by vendor for stock adjustments
        const itemsByVendor = {};
        for (const item of cart.items) {
            const vendorId = item.product.vendor.toString();
            if (!itemsByVendor[vendorId]) {
                itemsByVendor[vendorId] = [];
            }
            itemsByVendor[vendorId].push({
                product: item.product._id,
                name: item.product.name,
                variant: item.variant || null,
                quantity: item.quantity,
            });
        }

        const systemUserId = getSystemUserId();

        // Deduct stock and create adjustment records (all within session)
        await deductStockAndCreateAdjustments({
            itemsByVendor,
            systemUserId,
            reqUserId,
            session,
        });

        // STEP 4: Build and create order (WITH session)
        const orderItems = cart.items.map((item) => ({
            product: item.product._id,
            nameSnapshot: item.product.name,
            skuSnapshot: item.product.sku || null,
            variant: item.variant,
            quantity: item.quantity,
            priceAtPurchase: item.priceAtAddition,
            total: item.quantity * item.priceAtAddition,
        }));

        const totalAmount = orderItems.reduce((sum, item) => sum + item.total, 0);

        // Generate unique order ID
        const orderId = await createOrderId(session);

        const orderData = {
            user: reqUserId,
            orderId,
            items: orderItems,
            totalAmount,
            status: ORDER_STATUS.PENDING.value,
            payment: {
                method: validated.payment.method,
                amount: totalAmount,
            },
            shippingAddress: validated.shippingAddress,
        };

        // Create order within the session
        const [order] = await Order.create([orderData], { session });

        // Uncomment below to test rollback behavior
        // throw new Error("intentional error");

        // STEP 5: Clear cart (WITH session)
        cart.items = [];
        await cart.save({ session });

        // STEP 6: Commit transaction - everything succeeds together
        await session.commitTransaction();

        console.log("Order created successfully:", order._id);
        return order;

    } catch (error) {
        console.error("Order creation failed, rolling back:", error.message);

        // Abort transaction - MongoDB automatically reverts ALL changes
        // made within this session (stock, adjustments, order, cart)
        await session.abortTransaction();

        throw error;
    } finally {
        session.endSession();
    }
};


/**
 * Deduct stock and create stock adjustment records - ALL within the same session
 */
const deductStockAndCreateAdjustments = async ({ itemsByVendor, systemUserId, reqUserId, session }) => {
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


// ============================================================================
// 1️⃣ CORE ORDER FLOW FUNCTIONS
// ============================================================================

/**
 * Update overall order status with transition validation
 * @param {string} orderId - Order ID
 * @param {string} newStatus - New status to set
 * @param {string} actor - User performing the action (userId or 'system')
 */
export const updateOrderStatusService = async ({ orderId, newStatus, actor }) => {
    const order = await findOrderById(orderId);

    // Validate transition
    validateStatusTransition(ORDER_STATUS_TRANSITIONS, order.status, newStatus, "order status");

    // Update order status
    order.status = newStatus;

    // Update timestamps based on status
    if (newStatus === "delivered") {
        order.deliveredAt = new Date();
    }

    // Update all item statuses to match order status (for main flow statuses)
    const mainFlowStatuses = ["confirmed", "packed", "shipped", "in_transit", "delivered", "completed", "cancelled"];
    if (mainFlowStatuses.includes(newStatus)) {
        for (const item of order.items) {
            // Only update items that are in the main flow (not in return/exchange process)
            if (!item.return?.requested && !item.exchange?.requested) {
                item.status = newStatus;
            }
        }
    }

    await order.save();
    return order;
};

/**
 * Update status of a specific item in an order
 * @param {string} orderId - Order ID
 * @param {string} itemId - Item ID within the order
 * @param {string} newStatus - New status for the item
 */
export const updateOrderItemStatusService = async ({ orderId, itemId, newStatus }) => {
    const order = await findOrderById(orderId);
    const item = findOrderItem(order, itemId);

    // Validate transition
    validateStatusTransition(ORDER_ITEM_STATUS_TRANSITIONS, item.status, newStatus, "item status");

    item.status = newStatus;
    await order.save();

    return order;
};

/**
 * Update payment status and related fields
 * @param {string} orderId - Order ID
 * @param {string} newPaymentStatus - New payment status
 * @param {string} transactionId - Payment transaction ID (optional)
 */
export const updatePaymentStatusService = async ({ orderId, newPaymentStatus, transactionId = null }) => {
    const order = await findOrderById(orderId);

    // Validate transition
    validateStatusTransition(PAYMENT_STATUS_TRANSITIONS, order.payment.status, newPaymentStatus, "payment status");

    order.payment.status = newPaymentStatus;

    if (transactionId) {
        order.payment.transactionId = transactionId;
    }

    // Set timestamps based on status
    if (newPaymentStatus === "completed") {
        order.payment.paidAt = new Date();
    } else if (newPaymentStatus === "refunded") {
        order.payment.refundedAt = new Date();
    }

    await order.save();
    return order;
};

/**
 * Cancel entire order and revert stock
 * Only allowed before order is shipped
 * @param {string} orderId - Order ID
 * @param {string} actor - User performing cancellation
 * @param {string} reason - Cancellation reason
 */
export const cancelOrderService = async ({ orderId, actor, reason = "User requested cancellation" }) => {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        const order = await findOrderById(orderId, session);

        // Validate transition (cancellation only allowed before shipped)
        validateStatusTransition(ORDER_STATUS_TRANSITIONS, order.status, "cancelled", "order status");

        // Revert stock for all items
        await revertStockForOrder(order, session);

        // Update order status
        order.status = "cancelled";

        // Update all items to cancelled
        for (const item of order.items) {
            item.status = "cancelled";
            item.cancellation = {
                requested: true,
                status: "completed",
                reason: reason,
                requestedAt: new Date(),
                completedAt: new Date(),
            };
        }

        await order.save({ session });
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
 * Internal helper to restore inventory when order is cancelled/returned
 * @param {Order} order - Order document
 * @param {ClientSession} session - MongoDB session
 */
export const revertStockForOrder = async (order, session) => {
    const systemUserId = getSystemUserId();

    // Group items by vendor for stock adjustments
    const itemsByVendor = {};
    for (const item of order.items) {
        const product = await Product.findById(item.product).session(session);
        if (!product) continue;

        const vendorId = product.vendor.toString();
        if (!itemsByVendor[vendorId]) {
            itemsByVendor[vendorId] = [];
        }
        itemsByVendor[vendorId].push({
            product: item.product,
            variant: item.variant,
            quantity: item.quantity,
        });

        // Add stock back
        if (item.variant) {
            const variant = product.variants?.find(
                (v) => v._id.toString() === item.variant.toString()
            );
            if (variant) {
                variant.quantity += item.quantity;
                product.quantity = product.variants.reduce(
                    (sum, v) => sum + (v.quantity || 0),
                    0
                );
            }
        } else {
            product.quantity += item.quantity;
        }

        await product.save({ session });
    }

    // Create stock adjustment records for the addition
    for (const [vendorId, vendorItems] of Object.entries(itemsByVendor)) {
        const adjustmentItems = vendorItems.map((item) => {
            const obj = { product: item.product, quantity: item.quantity };
            if (item.variant) obj.variant = item.variant;
            return obj;
        });

        const stockAdjustment = new StockAdjustment({
            adjustmentType: "addition",
            adjustmentReason: `Order cancellation - Order ${order._id}`,
            note: "Auto stock restoration from order cancellation",
            vendor: mongoose.Types.ObjectId.createFromHexString(vendorId),
            items: adjustmentItems,
            createdBy: systemUserId,
        });

        await stockAdjustment.save({ session });
    }
};

/**
 * Admin override to force-complete an order
 * @param {string} orderId - Order ID
 * @param {string} note - Reason for force completion
 */
export const forceOrderCompletionService = async ({ orderId, note }) => {
    const order = await findOrderById(orderId);

    // Force completion regardless of current status (admin override)
    const previousStatus = order.status;
    order.status = "completed";

    // Mark all items as completed
    for (const item of order.items) {
        if (item.status !== "cancelled") {
            item.status = "completed";
        }
    }

    // Add note to order (you may want to add a notes field to the schema)
    console.log(`Order ${orderId} force-completed from ${previousStatus}. Note: ${note}`);

    await order.save();
    return order;
};

/**
 * Reopen a cancelled order (admin only)
 * @param {string} orderId - Order ID
 */
export const reopenCancelledOrderService = async ({ orderId }) => {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        const order = await findOrderById(orderId, session);

        if (order.status !== "cancelled") {
            throw new HTTP400Error("Only cancelled orders can be reopened");
        }

        // Check stock availability before reopening
        for (const item of order.items) {
            const product = await Product.findById(item.product).session(session);
            if (!product) {
                throw new HTTP404Error(`Product not found for item ${item.nameSnapshot}`);
            }

            if (item.variant) {
                const variant = product.variants?.find(
                    (v) => v._id.toString() === item.variant.toString()
                );
                if (!variant || variant.quantity < item.quantity) {
                    throw new HTTP400Error(`Insufficient stock to reopen order for ${item.nameSnapshot}`);
                }
            } else {
                if (product.quantity < item.quantity) {
                    throw new HTTP400Error(`Insufficient stock to reopen order for ${item.nameSnapshot}`);
                }
            }
        }

        // Deduct stock again
        const systemUserId = getSystemUserId();
        const itemsByVendor = {};

        for (const item of order.items) {
            const product = await Product.findById(item.product).session(session);
            const vendorId = product.vendor.toString();

            if (!itemsByVendor[vendorId]) {
                itemsByVendor[vendorId] = [];
            }
            itemsByVendor[vendorId].push({
                product: item.product,
                variant: item.variant,
                quantity: item.quantity,
            });

            // Deduct stock
            if (item.variant) {
                const variant = product.variants.find(
                    (v) => v._id.toString() === item.variant.toString()
                );
                if (variant) {
                    variant.quantity -= item.quantity;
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

        // Create stock adjustment records
        for (const [vendorId, vendorItems] of Object.entries(itemsByVendor)) {
            const adjustmentItems = vendorItems.map((item) => {
                const obj = { product: item.product, quantity: item.quantity };
                if (item.variant) obj.variant = item.variant;
                return obj;
            });

            const stockAdjustment = new StockAdjustment({
                adjustmentType: "deduction",
                adjustmentReason: `Order reopened - Order ${order._id}`,
                note: "Stock deduction for reopened order",
                vendor: mongoose.Types.ObjectId.createFromHexString(vendorId),
                items: adjustmentItems,
                createdBy: systemUserId,
            });

            await stockAdjustment.save({ session });
        }

        // Reset order status
        order.status = "pending";
        for (const item of order.items) {
            item.status = "pending";
            item.cancellation = {
                requested: false,
                status: undefined,
                reason: undefined,
                requestedAt: undefined,
                completedAt: undefined,
            };
        }

        await order.save({ session });
        await session.commitTransaction();

        return order;
    } catch (error) {
        await session.abortTransaction();
        throw error;
    } finally {
        session.endSession();
    }
};


// ============================================================================
// 2️⃣ RETURN FLOW FUNCTIONS
// ============================================================================

/**
 * Customer requests return for a specific item
 * @param {string} orderId - Order ID
 * @param {string} itemId - Item ID
 * @param {string} reason - Return reason
 */
export const requestItemReturnService = async ({ orderId, itemId, reason }) => {
    const order = await findOrderById(orderId);
    const item = findOrderItem(order, itemId);

    // Return can only be requested for delivered items
    if (item.status !== "delivered" && item.status !== "completed") {
        throw new HTTP400Error("Return can only be requested for delivered items");
    }

    if (item.return?.requested) {
        throw new HTTP400Error("Return already requested for this item");
    }

    item.return = {
        requested: true,
        status: "requested",
        reason: reason,
        requestedAt: new Date(),
    };

    await order.save();
    return order;
};

/**
 * Admin processes return request (approve/reject)
 * @param {string} orderId - Order ID
 * @param {string} itemId - Item ID
 * @param {string} action - 'approved' or 'rejected'
 * @param {string} rejectionReason - Reason if rejected
 */
export const processReturnRequestService = async ({ orderId, itemId, action, rejectionReason = null }) => {
    const order = await findOrderById(orderId);
    const item = findOrderItem(order, itemId);

    if (!item.return?.requested || item.return.status !== "requested") {
        throw new HTTP400Error("No pending return request for this item");
    }

    validateStatusTransition(RETURN_STATUS_TRANSITIONS, item.return.status, action, "return status");

    item.return.status = action;

    if (action === "rejected" && rejectionReason) {
        item.return.rejectionReason = rejectionReason;
    }

    await order.save();
    return order;
};

/**
 * Mark return as received at warehouse
 * @param {string} orderId - Order ID
 * @param {string} itemId - Item ID
 */
export const markReturnReceivedService = async ({ orderId, itemId }) => {
    const order = await findOrderById(orderId);
    const item = findOrderItem(order, itemId);

    if (!item.return?.requested) {
        throw new HTTP400Error("No return request for this item");
    }

    // Validate transition (should be in_transit or picked_up depending on your flow)
    const currentStatus = item.return.status;
    if (!["picked_up", "in_transit"].includes(currentStatus)) {
        throw new HTTP400Error(`Cannot mark as received from status: ${currentStatus}`);
    }

    item.return.status = "received";
    item.return.receivedAt = new Date();

    await order.save();
    return order;
};

/**
 * Restock returned item back to inventory
 * @param {string} orderId - Order ID
 * @param {string} itemId - Item ID
 */
export const restockReturnedItemService = async ({ orderId, itemId }) => {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        const order = await findOrderById(orderId, session);
        const item = findOrderItem(order, itemId);

        if (item.return?.status !== "received") {
            throw new HTTP400Error("Item must be received before restocking");
        }

        const product = await Product.findById(item.product).session(session);
        if (!product) {
            throw new HTTP404Error("Product not found");
        }

        // Add stock back
        if (item.variant) {
            const variant = product.variants?.find(
                (v) => v._id.toString() === item.variant.toString()
            );
            if (variant) {
                variant.quantity += item.quantity;
                product.quantity = product.variants.reduce(
                    (sum, v) => sum + (v.quantity || 0),
                    0
                );
            }
        } else {
            product.quantity += item.quantity;
        }

        await product.save({ session });

        // Create stock adjustment record
        const systemUserId = getSystemUserId();
        const stockAdjustment = new StockAdjustment({
            adjustmentType: "addition",
            adjustmentReason: `Return restock - Order ${order._id}, Item ${itemId}`,
            note: "Stock restored from returned item",
            vendor: product.vendor,
            items: [{
                product: item.product,
                variant: item.variant || undefined,
                quantity: item.quantity,
            }],
            createdBy: systemUserId,
        });

        await stockAdjustment.save({ session });
        await session.commitTransaction();

        return { success: true, message: "Item restocked successfully" };
    } catch (error) {
        await session.abortTransaction();
        throw error;
    } finally {
        session.endSession();
    }
};

/**
 * Complete return and issue refund
 * @param {string} orderId - Order ID
 * @param {string} itemId - Item ID
 * @param {number} refundAmount - Amount to refund
 */
export const completeReturnRefundService = async ({ orderId, itemId, refundAmount }) => {
    const order = await findOrderById(orderId);
    const item = findOrderItem(order, itemId);

    if (item.return?.status !== "received") {
        throw new HTTP400Error("Item must be received before refunding");
    }

    item.return.status = "refunded";
    item.return.refundedAt = new Date();
    item.return.refundAmount = refundAmount;

    // Update payment status if all items are refunded
    const allItemsRefunded = order.items.every(
        (i) => i.return?.status === "refunded" || i.status === "cancelled"
    );

    if (allItemsRefunded) {
        order.payment.status = "refunded";
        order.payment.refundedAt = new Date();
    } else {
        order.payment.status = "partially_refunded";
    }

    await order.save();
    return order;
};

/**
 * Reject return request
 * @param {string} orderId - Order ID
 * @param {string} itemId - Item ID
 * @param {string} reason - Rejection reason
 */
export const rejectReturnService = async ({ orderId, itemId, reason }) => {
    const order = await findOrderById(orderId);
    const item = findOrderItem(order, itemId);

    if (!item.return?.requested || item.return.status !== "requested") {
        throw new HTTP400Error("No pending return request for this item");
    }

    item.return.status = "rejected";
    item.return.rejectionReason = reason;

    await order.save();
    return order;
};


// ============================================================================
// 3️⃣ EXCHANGE FLOW FUNCTIONS
// ============================================================================

/**
 * Customer requests exchange for a specific item
 * @param {string} orderId - Order ID
 * @param {string} itemId - Item ID
 * @param {string} reason - Exchange reason
 */
export const requestExchangeService = async ({ orderId, itemId, reason }) => {
    const order = await findOrderById(orderId);
    const item = findOrderItem(order, itemId);

    // Exchange can only be requested for delivered items
    if (item.status !== "delivered" && item.status !== "completed") {
        throw new HTTP400Error("Exchange can only be requested for delivered items");
    }

    if (item.exchange?.requested) {
        throw new HTTP400Error("Exchange already requested for this item");
    }

    if (item.return?.requested) {
        throw new HTTP400Error("Cannot request exchange - return already requested");
    }

    item.exchange = {
        requested: true,
        status: "requested",
        reason: reason,
        requestedAt: new Date(),
    };

    await order.save();
    return order;
};

/**
 * Admin approves exchange request
 * @param {string} orderId - Order ID
 * @param {string} itemId - Item ID
 */
export const approveExchangeService = async ({ orderId, itemId }) => {
    const order = await findOrderById(orderId);
    const item = findOrderItem(order, itemId);

    if (!item.exchange?.requested || item.exchange.status !== "requested") {
        throw new HTTP400Error("No pending exchange request for this item");
    }

    validateStatusTransition(EXCHANGE_STATUS_TRANSITIONS, item.exchange.status, "approved", "exchange status");

    item.exchange.status = "approved";

    await order.save();
    return order;
};

/**
 * Create replacement order/item for exchange
 * @param {string} orderId - Order ID
 * @param {string} itemId - Item ID
 * @param {string} newVariantId - New variant ID (optional, if exchanging for different variant)
 */
export const createReplacementOrderService = async ({ orderId, itemId, newVariantId = null }) => {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        const order = await findOrderById(orderId, session);
        const item = findOrderItem(order, itemId);

        if (item.exchange?.status !== "approved") {
            throw new HTTP400Error("Exchange must be approved before creating replacement");
        }

        const product = await Product.findById(item.product).session(session);
        if (!product) {
            throw new HTTP404Error("Product not found");
        }

        // Determine which variant to use for replacement
        const replacementVariantId = newVariantId || item.variant;

        // Check stock for replacement
        if (replacementVariantId) {
            const variant = product.variants?.find(
                (v) => v._id.toString() === replacementVariantId.toString()
            );
            if (!variant || variant.quantity < item.quantity) {
                throw new HTTP400Error("Insufficient stock for replacement item");
            }
            // Deduct stock
            variant.quantity -= item.quantity;
            product.quantity = product.variants.reduce(
                (sum, v) => sum + (v.quantity || 0),
                0
            );
        } else {
            if (product.quantity < item.quantity) {
                throw new HTTP400Error("Insufficient stock for replacement item");
            }
            product.quantity -= item.quantity;
        }

        await product.save({ session });

        // Create stock adjustment for replacement
        const systemUserId = getSystemUserId();
        const stockAdjustment = new StockAdjustment({
            adjustmentType: "deduction",
            adjustmentReason: `Exchange replacement - Order ${order._id}`,
            note: "Stock deduction for exchange replacement",
            vendor: product.vendor,
            items: [{
                product: item.product,
                variant: replacementVariantId || undefined,
                quantity: item.quantity,
            }],
            createdBy: systemUserId,
        });

        await stockAdjustment.save({ session });

        // Update exchange status
        item.exchange.status = "replacement_shipped";
        item.exchange.replacementVariant = replacementVariantId;

        await order.save({ session });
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
 * Complete exchange and restock original item
 * @param {string} orderId - Order ID
 * @param {string} itemId - Item ID
 */
export const completeExchangeService = async ({ orderId, itemId }) => {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        const order = await findOrderById(orderId, session);
        const item = findOrderItem(order, itemId);

        if (!["replacement_shipped", "replacement_delivered"].includes(item.exchange?.status)) {
            throw new HTTP400Error("Exchange must have replacement shipped/delivered before completing");
        }

        // Restock original item
        const product = await Product.findById(item.product).session(session);
        if (product) {
            if (item.variant) {
                const variant = product.variants?.find(
                    (v) => v._id.toString() === item.variant.toString()
                );
                if (variant) {
                    variant.quantity += item.quantity;
                    product.quantity = product.variants.reduce(
                        (sum, v) => sum + (v.quantity || 0),
                        0
                    );
                }
            } else {
                product.quantity += item.quantity;
            }

            await product.save({ session });

            // Create stock adjustment for restock
            const systemUserId = getSystemUserId();
            const stockAdjustment = new StockAdjustment({
                adjustmentType: "addition",
                adjustmentReason: `Exchange original item restock - Order ${order._id}`,
                note: "Original item restocked after exchange completion",
                vendor: product.vendor,
                items: [{
                    product: item.product,
                    variant: item.variant || undefined,
                    quantity: item.quantity,
                }],
                createdBy: systemUserId,
            });

            await stockAdjustment.save({ session });
        }

        item.exchange.status = "completed";
        item.exchange.completedAt = new Date();

        await order.save({ session });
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
 * Reject exchange request
 * @param {string} orderId - Order ID
 * @param {string} itemId - Item ID
 * @param {string} reason - Rejection reason
 */
export const rejectExchangeService = async ({ orderId, itemId, reason }) => {
    const order = await findOrderById(orderId);
    const item = findOrderItem(order, itemId);

    if (!item.exchange?.requested || item.exchange.status !== "requested") {
        throw new HTTP400Error("No pending exchange request for this item");
    }

    item.exchange.status = "rejected";
    item.exchange.rejectionReason = reason;

    await order.save();
    return order;
};


// ============================================================================
// 4️⃣ REFUND FLOW FUNCTIONS
// ============================================================================

/**
 * Issue manual refund without return
 * @param {string} orderId - Order ID
 * @param {number} amount - Refund amount
 * @param {string} reason - Refund reason
 */
export const issueRefundService = async ({ orderId, amount, reason }) => {
    const order = await findOrderById(orderId);

    if (order.payment.status !== "completed") {
        throw new HTTP400Error("Cannot refund - payment not completed");
    }

    if (amount > order.totalAmount) {
        throw new HTTP400Error("Refund amount cannot exceed order total");
    }

    // Determine if full or partial refund
    const isFullRefund = amount >= order.totalAmount;

    order.payment.status = isFullRefund ? "refunded" : "partially_refunded";
    order.payment.refundedAt = new Date();
    order.payment.refundAmount = (order.payment.refundAmount || 0) + amount;
    order.payment.refundReason = reason;

    await order.save();
    return order;
};

/**
 * Refund for a specific returned item
 * @param {string} orderId - Order ID
 * @param {string} itemId - Item ID
 */
export const refundReturnedItemService = async ({ orderId, itemId }) => {
    const order = await findOrderById(orderId);
    const item = findOrderItem(order, itemId);

    if (item.return?.status !== "received") {
        throw new HTTP400Error("Item must be received before refunding");
    }

    const refundAmount = item.total;

    item.return.status = "refunded";
    item.return.refundedAt = new Date();
    item.return.refundAmount = refundAmount;

    // Update payment status
    const totalRefunded = order.items
        .filter((i) => i.return?.refundAmount)
        .reduce((sum, i) => sum + i.return.refundAmount, 0) + refundAmount;

    if (totalRefunded >= order.totalAmount) {
        order.payment.status = "refunded";
    } else {
        order.payment.status = "partially_refunded";
    }
    order.payment.refundedAt = new Date();

    await order.save();
    return order;
};

/**
 * Process partial refund for selected items
 * @param {string} orderId - Order ID
 * @param {number} amount - Total refund amount
 * @param {Array} items - Array of item IDs and amounts to refund
 */
export const processPartialRefundService = async ({ orderId, amount, items }) => {
    const order = await findOrderById(orderId);

    if (order.payment.status !== "completed" && order.payment.status !== "partially_refunded") {
        throw new HTTP400Error("Cannot process refund for this payment status");
    }

    let totalItemRefund = 0;

    for (const refundItem of items) {
        const item = findOrderItem(order, refundItem.itemId);
        item.refundAmount = (item.refundAmount || 0) + refundItem.amount;
        totalItemRefund += refundItem.amount;
    }

    if (totalItemRefund !== amount) {
        throw new HTTP400Error("Item refund amounts must equal total refund amount");
    }

    const previousRefund = order.payment.refundAmount || 0;
    const newTotalRefund = previousRefund + amount;

    if (newTotalRefund > order.totalAmount) {
        throw new HTTP400Error("Total refunds cannot exceed order amount");
    }

    order.payment.refundAmount = newTotalRefund;
    order.payment.status = newTotalRefund >= order.totalAmount ? "refunded" : "partially_refunded";
    order.payment.refundedAt = new Date();

    await order.save();
    return order;
};

/**
 * Mark refund as completed (after payment gateway confirmation)
 * @param {string} orderId - Order ID
 * @param {string} transactionId - Refund transaction ID
 */
export const markRefundCompletedService = async ({ orderId, transactionId }) => {
    const order = await findOrderById(orderId);

    if (!["partially_refunded", "refunded"].includes(order.payment.status)) {
        throw new HTTP400Error("No refund to confirm for this order");
    }

    order.payment.refundTransactionId = transactionId;
    order.payment.refundConfirmedAt = new Date();

    await order.save();
    return order;
};

/**
 * Reverse a mistaken refund
 * @param {string} orderId - Order ID
 * @param {string} refundId - Refund transaction ID to reverse
 */
export const reverseRefundService = async ({ orderId, refundId }) => {
    const order = await findOrderById(orderId);

    if (!["partially_refunded", "refunded"].includes(order.payment.status)) {
        throw new HTTP400Error("No refund to reverse for this order");
    }

    // Reset payment status to completed
    order.payment.status = "completed";
    order.payment.refundAmount = 0;
    order.payment.refundedAt = null;
    order.payment.refundTransactionId = null;
    order.payment.refundReversedAt = new Date();
    order.payment.reversedRefundId = refundId;

    // Reset item refund statuses
    for (const item of order.items) {
        if (item.return?.status === "refunded") {
            item.return.status = "received";
            item.return.refundedAt = null;
            item.return.refundAmount = null;
        }
        if (item.refundAmount) {
            item.refundAmount = 0;
        }
    }

    await order.save();
    return order;
};


// ============================================================================
// 5️⃣ INVENTORY / ADMIN UTILITIES
// ============================================================================

/**
 * Manual stock correction by admin
 * @param {string} productId - Product ID
 * @param {string} variantId - Variant ID (optional)
 * @param {number} qty - Quantity to adjust (positive for addition, negative for deduction)
 * @param {string} reason - Reason for adjustment
 * @param {string} adminUserId - Admin user ID
 */
export const manualStockCorrectionService = async ({ productId, variantId = null, qty, reason, adminUserId }) => {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        const product = await Product.findById(productId).session(session);
        if (!product) {
            throw new HTTP404Error("Product not found");
        }

        if (variantId) {
            const variant = product.variants?.find(
                (v) => v._id.toString() === variantId.toString()
            );
            if (!variant) {
                throw new HTTP404Error("Variant not found");
            }
            variant.quantity += qty;
            if (variant.quantity < 0) {
                throw new HTTP400Error("Stock cannot go negative");
            }
            product.quantity = product.variants.reduce(
                (sum, v) => sum + (v.quantity || 0),
                0
            );
        } else {
            product.quantity += qty;
            if (product.quantity < 0) {
                throw new HTTP400Error("Stock cannot go negative");
            }
        }

        await product.save({ session });

        // Create stock adjustment record
        const stockAdjustment = new StockAdjustment({
            adjustmentType: qty > 0 ? "addition" : "deduction",
            adjustmentReason: reason,
            note: "Manual stock correction by admin",
            vendor: product.vendor,
            items: [{
                product: productId,
                variant: variantId || undefined,
                quantity: Math.abs(qty),
            }],
            createdBy: adminUserId,
        });

        await stockAdjustment.save({ session });
        await session.commitTransaction();

        return { success: true, newQuantity: variantId ? product.variants.find(v => v._id.toString() === variantId).quantity : product.quantity };
    } catch (error) {
        await session.abortTransaction();
        throw error;
    } finally {
        session.endSession();
    }
};

/**
 * Validate stock availability before order creation
 * @param {Array} cartItems - Array of cart items with product and quantity
 */
export const validateStockBeforeOrderService = async (cartItems) => {
    const insufficientItems = [];

    for (const item of cartItems) {
        const product = await Product.findById(item.product);
        if (!product) {
            insufficientItems.push({
                productId: item.product,
                name: item.name || "Unknown",
                reason: "Product not found",
            });
            continue;
        }

        if (item.variant) {
            const variant = product.variants?.find(
                (v) => v._id.toString() === item.variant.toString()
            );
            if (!variant) {
                insufficientItems.push({
                    productId: item.product,
                    variantId: item.variant,
                    name: product.name,
                    reason: "Variant not found",
                });
            } else if (variant.quantity < item.quantity) {
                insufficientItems.push({
                    productId: item.product,
                    variantId: item.variant,
                    name: `${product.name} - ${variant.name}`,
                    available: variant.quantity,
                    requested: item.quantity,
                    reason: "Insufficient stock",
                });
            }
        } else {
            if (product.quantity < item.quantity) {
                insufficientItems.push({
                    productId: item.product,
                    name: product.name,
                    available: product.quantity,
                    requested: item.quantity,
                    reason: "Insufficient stock",
                });
            }
        }
    }

    return {
        valid: insufficientItems.length === 0,
        insufficientItems,
    };
};

/**
 * Reserve stock for order (deduct from inventory)
 * Used internally during order creation
 * @param {Order} order - Order document
 * @param {ClientSession} session - MongoDB session
 */
export const reserveStockForOrderService = async (order, session) => {
    const systemUserId = getSystemUserId();
    const itemsByVendor = {};

    for (const item of order.items) {
        const product = await Product.findById(item.product).session(session);
        if (!product) continue;

        const vendorId = product.vendor.toString();
        if (!itemsByVendor[vendorId]) {
            itemsByVendor[vendorId] = [];
        }
        itemsByVendor[vendorId].push({
            product: item.product,
            variant: item.variant,
            quantity: item.quantity,
        });

        // Deduct stock
        if (item.variant) {
            const variant = product.variants?.find(
                (v) => v._id.toString() === item.variant.toString()
            );
            if (variant) {
                if (variant.quantity < item.quantity) {
                    throw new HTTP400Error(`Insufficient stock for ${product.name}`);
                }
                variant.quantity -= item.quantity;
                product.quantity = product.variants.reduce(
                    (sum, v) => sum + (v.quantity || 0),
                    0
                );
            }
        } else {
            if (product.quantity < item.quantity) {
                throw new HTTP400Error(`Insufficient stock for ${product.name}`);
            }
            product.quantity -= item.quantity;
        }

        await product.save({ session });
    }

    // Create stock adjustment records
    for (const [vendorId, vendorItems] of Object.entries(itemsByVendor)) {
        const adjustmentItems = vendorItems.map((item) => {
            const obj = { product: item.product, quantity: item.quantity };
            if (item.variant) obj.variant = item.variant;
            return obj;
        });

        const stockAdjustment = new StockAdjustment({
            adjustmentType: "deduction",
            adjustmentReason: `Stock reserved for Order ${order._id}`,
            note: "Auto stock reservation on order creation",
            vendor: mongoose.Types.ObjectId.createFromHexString(vendorId),
            items: adjustmentItems,
            createdBy: systemUserId,
        });

        await stockAdjustment.save({ session });
    }
};
