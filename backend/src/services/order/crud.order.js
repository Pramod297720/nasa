// services/order/crud.order.js
import mongoose from "mongoose";

import { Cart } from "../../model/cart.js";
import { Product } from "../../model/product.js";
import { Order } from "../../model/order.js";
import { CustomerPayment } from "../../model/customerPayment.js";
import { VendorOrder } from "../../model/vendorOrder.js";
import { Refund } from "../../model/refund.js";
import { VendorPayable } from "../../model/vendorPayable.js";

import { createVendorPayableService } from "./vendorPayable.order.js";

import {
  HTTP400Error,
  HTTP401Error,
  HTTP404Error,
  HTTP422Error,
} from "../../errors/httpErrors.js";

import { getSystemUserId } from "../../config/systemUser.js";
import { User } from "../../model/user.js";

import {
  deductStockAndCreateAdjustments,
  transformOrder,
  deriveOrderStatus,
  transformVendorOrder,
  sendOrderCreatedNotification,
} from "./helpers.order.js";

import { transitionOrderItemStateService } from "./update.order.js";

import {
  LOGISTICS_STATUS,
  ORDER_STATUS,
  PAYMENT_METHOD,
  PAYMENT_STATUS,
  CANCELLATION_STATUS,
} from "../../utils/ORDER_STATUS.constants.js";

import {
  minimalOrderSchema,
  orderIdSchema,
  orderItemUpdateSchema,
} from "../../validators/orderSchema.js";

import { mapIds } from "../../utils/mapIds.js";
import { getOrderShippingChargesService } from "./shipping.order.js";
import { getBranchFromAddress } from "../logistics/routing.service.js";
import { validateDeliveryAddress } from "../address/deliveryAddressValidation.service.js";
import { validate } from "node-cron";

// ============================================================================
// INTERNAL HELPERS
// ============================================================================

const canTransitionLogistics = (from, to) => {
  if (!from || !to) return true;
  if (from === to) return true;

  const allowed = {
    [LOGISTICS_STATUS.PENDING.value]: [
      LOGISTICS_STATUS.PACKED.value,
      LOGISTICS_STATUS.FAILED.value,
    ],
    [LOGISTICS_STATUS.PACKED.value]: [
      LOGISTICS_STATUS.IN_TRANSIT.value,
      LOGISTICS_STATUS.FAILED.value,
    ],
    [LOGISTICS_STATUS.IN_TRANSIT.value]: [
      LOGISTICS_STATUS.OUT_FOR_DELIVERY.value,
      LOGISTICS_STATUS.FAILED.value,
    ],
    [LOGISTICS_STATUS.OUT_FOR_DELIVERY.value]: [
      LOGISTICS_STATUS.DELIVERED.value,
      LOGISTICS_STATUS.FAILED.value,
    ],
    [LOGISTICS_STATUS.DELIVERED.value]: [],
    [LOGISTICS_STATUS.FAILED.value]: [
      LOGISTICS_STATUS.PACKED.value,
      LOGISTICS_STATUS.IN_TRANSIT.value,
      LOGISTICS_STATUS.OUT_FOR_DELIVERY.value,
    ],
  };

  const next = allowed[from] || [];
  return next.includes(to);
};

const assertNotCancelled = (orderItem) => {
  if (orderItem?.cancellation?.status === CANCELLATION_STATUS.COMPLETED.value) {
    throw new HTTP400Error("Cannot update a cancelled item");
  }
};

const cartItemKey = (productId, variantId = null) =>
  `${productId?.toString() || ""}:${variantId?.toString() || ""}`;

const selectCartItemsForOrder = (cartItems = [], requestedItems = null) => {
  if (!Array.isArray(requestedItems) || requestedItems.length === 0) {
    return cartItems;
  }

  const requestedByKey = new Map(
    requestedItems.map((item) => [
      cartItemKey(item.productId, item.variantId),
      Number(item.quantity || 1),
    ]),
  );

  return cartItems
    .filter((item) =>
      requestedByKey.has(cartItemKey(item.product?._id || item.product, item.variant)),
    )
    .map((item) => ({
      product: item.product,
      variant: item.variant || null,
      quantity: requestedByKey.get(cartItemKey(item.product?._id || item.product, item.variant)),
      priceAtAddition: item.priceAtAddition,
    }));
};

const removeOrderedCartItems = (cart, orderedItems = [], requestedItems = null) => {
  if (!Array.isArray(requestedItems) || requestedItems.length === 0) {
    cart.items = [];
    return;
  }

  const orderedByKey = new Map(
    orderedItems.map((item) => [
      cartItemKey(item.product?._id || item.product, item.variant),
      Number(item.quantity || 1),
    ]),
  );

  cart.items = cart.items.flatMap((item) => {
    const key = cartItemKey(item.product?._id || item.product, item.variant);
    const orderedQuantity = orderedByKey.get(key) || 0;
    if (!orderedQuantity) return [item];

    const remainingQuantity = Number(item.quantity || 0) - orderedQuantity;
    if (remainingQuantity <= 0) return [];
    item.quantity = remainingQuantity;
    return [item];
  });
};

/**
 * ✅ Enum-safe VendorOrder.status setter
 * Never writes invalid enum (fixes your "pending not valid" error)
 */
const pickValidVendorOrderStatus = (desired) => {
  const allowed = VendorOrder.schema.path("status")?.enumValues || [];
  if (!allowed.length) return desired; // no enum enforced

  if (allowed.includes(desired)) return desired;

  // map "pending" -> best fallback
  if (desired === "pending") {
    if (allowed.includes("processing")) return "processing";
    return allowed[0];
  }

  return allowed[0];
};

/**
 * ✅ Safer vendor order recompute:
 * - "completed" when all active items delivered (or no active items)
 * - otherwise "processing" (NOT "pending")
 */
const recomputeVendorOrderState = (vendorOrderDoc) => {
  const items = vendorOrderDoc.items || [];

  const isItemCancelled = (it) =>
    it?.cancellation?.status === CANCELLATION_STATUS.COMPLETED.value ||
    it?.paymentStatus === PAYMENT_STATUS.FAILED.value;

  const isItemDelivered = (it) =>
    it?.logisticsStatus === LOGISTICS_STATUS.DELIVERED.value;

  const activeItems = items.filter((it) => !isItemCancelled(it));

  const allActiveDelivered =
    activeItems.length > 0 && activeItems.every((it) => isItemDelivered(it));

  if (activeItems.length === 0) {
    vendorOrderDoc.status = pickValidVendorOrderStatus("completed");
    vendorOrderDoc.orderOpen = false;
    vendorOrderDoc.orderClosedDate =
      vendorOrderDoc.orderClosedDate || new Date();
    return;
  }

  if (allActiveDelivered) {
    vendorOrderDoc.status = pickValidVendorOrderStatus("completed");
    vendorOrderDoc.orderOpen = false;
    vendorOrderDoc.orderClosedDate =
      vendorOrderDoc.orderClosedDate || new Date();
    return;
  }

  // Not completed => keep it open and in-progress
  vendorOrderDoc.status = pickValidVendorOrderStatus("processing");
  vendorOrderDoc.orderOpen = true;
  vendorOrderDoc.orderClosedDate = null;
};

// ============================================================================
// GET SERVICES
// ============================================================================

export const getVendorOrderByIdService = async (orderId, vendorId) => {
  orderIdSchema.parse(orderId);
  if (!vendorId) throw new HTTP404Error("Vendor ID is required");

  // Find the order first, then get the vendor order
  const order = await Order.findOne({ orderId })
    .populate({
      path: "vendorOrders",
      populate: [
        { path: "items.product", select: "name sku price vendor thumbnailImage" },
        { path: "items.variant", select: "name sku" },

        { path: "items.vendor", select: "vendorName" },
        { path: "vendor", select: "vendorName vendorPhone vendorEmail" }
      ]
    })
    .populate("customerPayments")
    .populate("shippingAddress.province", "name code")
    .populate("shippingAddress.district", "name")
    .populate("shippingAddress.municipality", "name type")
    .populate("logistics.destinationBranch", "branchName branchCode");

  if (!order) throw new HTTP404Error("Order not found");

  // Find vendor order for this vendor
  const vendorOrder = order.vendorOrders?.find(vo =>
    (vo.vendor?._id?.toString() || vo.vendor?.toString()) === vendorId.toString()
  );

  if (!vendorOrder)
    throw new HTTP404Error("No vendor order found for this vendor");

  // Fetch refunds for this vendor order's items
  const itemIds = vendorOrder.items?.map(item => item._id) || [];
  const refunds = await Refund.find({ orderItemId: { $in: itemIds } })
    .populate("vendorId", "vendorName")
    .lean();

  // Transform the vendor order into frontend-ready format
  return transformVendorOrder(order, vendorOrder, refunds);
};

export const getOrderByIdService = async (orderId, { customerId = null } = {}) => {
  orderIdSchema.parse(orderId);

  const order = await Order.findOne({ orderId, ...(customerId ? { user: customerId } : {}) })
    .populate("user", "fullName email phone")
    .populate({
      path: "vendorOrders",
      populate: [
        { path: "vendor", select: "vendorName  vendorEmail vendorPhone " },
        { path: "items.product", select: "name sku price vendor thumbnailImage" },
        { path: "items.variant", select: "name sku" },
        { path: "items.vendor", select: "vendorName vendorEmail vendorPhone " }
      ]
    })
    .populate("customerPayments")
    .populate("shippingAddress.province", "name code")
    .populate("shippingAddress.district", "name")
    .populate("shippingAddress.municipality", "name type")
    .populate("logistics.destinationBranch", "branchName branchCode");

  if (!order) throw new HTTP404Error("No such order found");

  // Fetch refunds for this order
  const refunds = await Refund.find({ orderId: order._id })
    .populate("vendorId", "vendorName fullName businessName")
    .lean();

  // Let transformOrder handle subtotal, shipping, and total
  return transformOrder(order, refunds);
};

export const getOrdersService = async ({
  page = 1,
  pageSize = 10,
  sortOrder = "desc",
  vendorId = null,
  customerId = null,
  productId = null,
  orderStatus = null,
  paymentStatus = null,
  logisticsStatus = null,
  search = "",
  isVendorUser = false,
} = {}) => {
  console.log("params:", {
    page,
    pageSize,
    vendorId,
    customerId,
    productId,
    orderStatus,
    paymentStatus,
    logisticsStatus,
    search,
    isVendorUser,
  })
  const query = {};
  // Basic filters
  if (customerId && !isVendorUser) query.user = customerId;
  if (isVendorUser) {
    if (!vendorId) throw new HTTP401Error("Vendor identity is required");
    const vendorOrderIds = await VendorOrder.find({ vendor: vendorId }).distinct("_id");
    query.vendorOrders = { $in: vendorOrderIds };
  }
  if (orderStatus) query.status = orderStatus;
  if (logisticsStatus) query.status = logisticsStatus;

  // Search
  if (search) {
    const searchRegex = { $regex: search, $options: "i" };
    query.$or = [
      { orderId: searchRegex },
      { "shippingAddress.fullName": searchRegex },
      { "shippingAddress.phone1": searchRegex },
      { "shippingAddress.phone2": searchRegex },
    ];
  }

  const skip = (page - 1) * pageSize;
  const sortDirection = sortOrder === "asc" ? 1 : -1;

  const [orders, totalOrders] = await Promise.all([
    Order.find(query)
      .populate("user", "fullName email phone")
      .populate({
        path: "vendorOrders",
        populate: [
          { path: "vendor", select: "vendorName vendorEmail vendorPhone " },
          { path: "items.product", select: "name sku price vendor thumbnailImage" },
          { path: "items.variant", select: "name sku" },
          { path: "items.vendor", select: "vendorName vendorEmail vendorPhone " }
        ]
      })
      .populate("customerPayments")
      .populate("shippingAddress.province", "name code")
      .populate("shippingAddress.district", "name")
      .populate("shippingAddress.municipality", "name type")
      .populate("logistics.destinationBranch", "branchName branchCode")
      .sort({ orderDate: sortDirection })
      .skip(skip)
      .limit(pageSize)
      .lean(),
    Order.countDocuments(query),
  ]);

  // A vendor receives only its own fulfillment order DTO, never the main order.
  const filteredOrders = isVendorUser
    ? orders.flatMap((order) => {
      const vendorOrder = order.vendorOrders?.find((vo) =>
        (vo.vendor?._id?.toString() || vo.vendor?.toString()) === vendorId.toString(),
      );
      return vendorOrder ? [transformVendorOrder(order, vendorOrder)] : [];
    })
    : orders.map(order => transformOrder(order));
  return {
    orders: filteredOrders,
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

// ============================================================================
// CREATE ORDER
// ============================================================================

export const createOrderService = async (reqBody) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const reqUserId = reqBody.userId;
    if (!reqUserId) throw new HTTP401Error("User ID is required");
    const parseResult = minimalOrderSchema.safeParse(reqBody);
    console.log(reqBody)

    if (!parseResult.success) {
      console.dir(parseResult.error.errors, { depth: null });

      throw new HTTP422Error(
        "Order validation failed",
        parseResult.error.errors,
      );
    }
    const validated = parseResult.data;
    const customer = await User.findById(reqUserId).select("name phone").session(session);
    if (!customer?.name || !/^\d{10}$/.test(customer.phone)) {
      throw new HTTP422Error("Add your name and a valid phone number to your profile before checkout.");
    }
    const shippingAddress = await validateDeliveryAddress({
      ...validated.shippingAddress,
      fullName: validated.shippingAddress.fullName || customer.name,
      // phone1 is the primary contact number; fall back to the customer's
      // profile phone if the shipping address didn't supply one. phone2 is
      // always optional and only carried over if the customer entered it.
      phone1: validated.shippingAddress.phone1 || customer.phone,
      phone2: validated.shippingAddress.phone2 || "",
    });
    const destinationRoute = await getBranchFromAddress(shippingAddress);

    const cart = await Cart.findOne({ user: reqUserId })
      .populate("items.product")
      .session(session);

    if (!cart || !cart.items.length) throw new HTTP404Error("Cart is empty");

    const orderCartItems = selectCartItemsForOrder(cart.items, validated.items);
    if (!orderCartItems.length) {
      throw new HTTP404Error("Selected product is no longer in your cart");
    }

    for (const item of orderCartItems) {
      const product = await Product.findById(item.product._id).session(session);
      if (!product)
        throw new HTTP404Error(
          `Product not found: ${item.product?.name || "Unknown"}`,
        );

      if (item.variant) {
        const variant = product.variants?.find(
          (v) => v._id.toString() === item.variant.toString(),
        );
        if (!variant)
          throw new HTTP404Error(`Variant not found for ${product.name}`);
        if (variant.quantity < item.quantity)
          throw new HTTP400Error(
            `Insufficient stock for variant ${variant.name}`,
          );
      } else {
        if (product.quantity < item.quantity)
          throw new HTTP400Error(`Insufficient stock for ${product.name}`);
      }
    }

    // STEP 3: Deduct stock & create adjustment records
    const systemUserId = getSystemUserId();
    const itemsByVendor = {};
    orderCartItems.forEach(item => {
      const vendorId = item.product.vendor.toString();
      if (!itemsByVendor[vendorId]) itemsByVendor[vendorId] = [];
      itemsByVendor[vendorId].push({
        product: item.product._id,
        variant: item.variant || null,
        quantity: item.quantity,
        priceAtAddition: item.priceAtAddition,
        nameSnapshot: item.product.name,
        skuSnapshot: item.product.sku
      });
    });
    await deductStockAndCreateAdjustments({ itemsByVendor, systemUserId, reqUserId, session });

    // Calculate subtotal (items only)
    const subtotal = orderCartItems.reduce((sum, item) => sum + (item.priceAtAddition * item.quantity), 0);

    // STEP 3.5: Get shipping charges vendor-wise
    const shippingChargesResult = await getOrderShippingChargesService(reqUserId, {
      ...shippingAddress,
      items: validated.items,
    });
    const vendorShippingCharges = shippingChargesResult.vendorWiseCharge;
    const shippingCharges = Object.values(vendorShippingCharges).reduce((sum, charge) => sum + (charge || 0), 0);

    // Save all pricing fields
    const totalAmount = subtotal + shippingCharges;

    // Create main order first (without vendorOrders yet)
    const orderData = {
      user: reqUserId,
      subtotal,
      shippingCharges,
      totalAmount,
      status: validated.payment.method === PAYMENT_METHOD.COD.value ? ORDER_STATUS.CONFIRMED.value : ORDER_STATUS.AWAITING_PAYMENT.value,
      shippingAddress,
      logistics: {
        courier: destinationRoute.courier,
        destinationBranch: destinationRoute.branchId,
        destinationBranchCode: destinationRoute.branchCode,
        destinationBranchName: destinationRoute.branchName,
        shippingZone: destinationRoute.zone,
      },
      totalPaid: 0,
      totalRefunded: 0
    };
    console.log("oxc", orderData);
    const [order] = await Order.create([orderData], { session });

    // STEP 4: Create vendor orders with items and shippingCharges
    const vendorOrderIds = await createVendorOrders({
      mainOrder: order,
      itemsByVendor,
      validated,
      userId: reqUserId,
      session,
      vendorShippingCharges
    });

    order.vendorOrders = vendorOrderIds;
    await order.save({ session, validateModifiedOnly: true });

    const [customerPayment] = await CustomerPayment.create(
      [
        {
          orderId: order._id,
          method: validated.payment.method,
          status:
            validated.payment.method === PAYMENT_METHOD.COD.value
              ? PAYMENT_STATUS.PENDING.value
              : PAYMENT_STATUS.INITIATED.value,
          amount: totalAmount,
        },
      ],
      { session },
    );

    order.customerPayments = [customerPayment._id];
    await order.save({ session, validateModifiedOnly: true });

    removeOrderedCartItems(cart, orderCartItems, validated.items);
    await cart.save({ session });

    await sendOrderCreatedNotification(order);

    await session.commitTransaction();
    return mapIds(order);
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
};

// ============================================================================
// CREATE VENDOR ORDERS HELPER
// =========================================================================
export const createVendorOrders = async ({ mainOrder, itemsByVendor, validated, userId, session, vendorShippingCharges = {} }) => {
  const vendorOrderIds = [];
  for (const [vendorId, items] of Object.entries(itemsByVendor)) {
    const [vendorOrder] = await VendorOrder.create([{
      user: userId,
      orderId: mainOrder._id,
      status: ORDER_STATUS.AWAITING_PAYMENT.value,
      orderOpen: true,
      items: [],
      shippingCharges: vendorShippingCharges[vendorId] || 0,
      vendor: vendorId
    }], { session });
    const orderItems = items.map(item => ({
      vendorOrderId: vendorOrder._id,
      product: item.product,
      variant: item.variant || null,
      quantity: item.quantity,
      nameSnapshot: item.nameSnapshot,
      skuSnapshot: item.skuSnapshot,
      priceAtPurchase: item.priceAtAddition,
      paymentStatus: validated.payment.method === PAYMENT_METHOD.COD.value ? PAYMENT_STATUS.PENDING.value : PAYMENT_STATUS.INITIATED.value,
      logisticsStatus: LOGISTICS_STATUS.PENDING.value,
      vendor: vendorId
    }));
    vendorOrder.items = orderItems;
    await vendorOrder.save({ session });
    vendorOrderIds.push(vendorOrder._id);
  }
  return vendorOrderIds;
};

// ============================================================================
// UPDATE ORDER ITEM (ADMIN/CUSTOMER SERVICE)
// ============================================================================

export const updateOrderItemService = async (reqBody) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const parseResult = orderItemUpdateSchema.safeParse(reqBody);
    if (!parseResult.success) {
      throw new HTTP422Error("Validation failed", parseResult.error.errors);
    }
    const validated = parseResult.data;

    const order = await Order.findOne({ orderId: validated.orderId })
      .populate("vendorOrders")
      .populate("customerPayments")
      .session(session);

    if (!order) throw new HTTP404Error("Order not found");

    let orderItem = null;
    let vendorOrder = null;

    for (const vo of order.vendorOrders || []) {
      const item = vo.items?.id(validated.orderItemId);
      if (item) {
        orderItem = item;
        vendorOrder = vo;
        break;
      }
    }

    if (!orderItem) throw new HTTP404Error("Order item not found");

    assertNotCancelled(orderItem);

    const primaryPayment = order.customerPayments?.[0];

    if (validated.paymentStatus) {
      if (primaryPayment?.method !== PAYMENT_METHOD.COD.value) {
        throw new HTTP400Error(
          "Payment status can only be manually updated for COD orders",
        );
      }
      if (orderItem.paymentStatus !== PAYMENT_STATUS.PENDING.value) {
        throw new HTTP400Error(
          "Payment status can only be updated from 'pending' state",
        );
      }
      if (validated.paymentStatus !== PAYMENT_STATUS.COMPLETED.value) {
        throw new HTTP400Error(
          "Payment status can only be updated to 'completed' for COD orders",
        );
      }
      if (orderItem.logisticsStatus !== LOGISTICS_STATUS.DELIVERED.value && validated.logisticsStatus !== LOGISTICS_STATUS.DELIVERED.value) {
        throw new HTTP400Error(
          "COD payment can be completed only after delivery",
        );
      }
    }

    if (validated.logisticsStatus) {
      if (
        !canTransitionLogistics(
          orderItem.logisticsStatus,
          validated.logisticsStatus,
        )
      ) {
        throw new HTTP400Error("Invalid logistics transition");
      }
    }

    if (validated.cancellation) {
      if (
        validated.cancellation.status &&
        orderItem.cancellation.status === CANCELLATION_STATUS.COMPLETED.value &&
        validated.cancellation.status !== CANCELLATION_STATUS.COMPLETED.value
      ) {
        throw new HTTP400Error(
          "Cannot change cancellation status after completion",
        );
      }
    }

    // Call the centralized state machine coordinator to handle state modifications and side-effects
    await transitionOrderItemStateService(
      orderItem,
      order,
      vendorOrder,
      {
        logisticsStatus: validated.logisticsStatus,
        paymentStatus: validated.paymentStatus,
        cancellation: validated.cancellation
      },
      session,
      reqBody.userId
    );

    await vendorOrder.save({ session });

    const allItems = order.vendorOrders?.flatMap((vo) => vo.items || []) || [];
    order.status = deriveOrderStatus(allItems);
    await order.save({ session });

    const refunds = await Refund.find({ orderId: order._id })
      .populate("vendorId", "fullName businessName")
      .lean()
      .session(session);

    await session.commitTransaction();
    return transformOrder(order, refunds);
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
};

// ============================================================================
// UPDATE VENDOR ORDER (VENDOR SERVICE) - BULK ITEM UPDATE
// ============================================================================

export const updateVendorOrderService = async ({
  orderId,
  vendorId,
  updates = { items: [] },
}) => {
  orderIdSchema.parse(orderId);

  if (!vendorId) throw new HTTP404Error("Vendor ID is required");
  if (!Array.isArray(updates.items) || updates.items.length === 0) {
    throw new HTTP400Error("No updates provided");
  }

  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const order = await Order.findOne({ orderId })
      .populate("vendorOrders")
      .populate("customerPayments")
      .session(session);

    if (!order) throw new HTTP404Error("Order not found");

    const vendorOrder = (order.vendorOrders || []).find((vo) =>
      vo.items?.some((it) => it.vendor?.toString() === vendorId),
    );

    if (!vendorOrder)
      throw new HTTP404Error("No vendor order found for this vendor");

    const primaryPayment = order.customerPayments?.[0];

    for (const u of updates.items) {
      const item = vendorOrder.items?.id(u.orderItemId);
      if (!item)
        throw new HTTP404Error(`Order item not found: ${u.orderItemId}`);

      if (item.vendor?.toString() !== vendorId) {
        throw new HTTP401Error(
          "You are not allowed to update items that are not yours",
        );
      }

      assertNotCancelled(item);

      if (u.paymentStatus) {
        if (primaryPayment?.method !== PAYMENT_METHOD.COD.value) {
          throw new HTTP400Error(
            "Payment status can only be manually updated for COD orders",
          );
        }
        if (item.paymentStatus !== PAYMENT_STATUS.PENDING.value) {
          throw new HTTP400Error(
            "Payment status can only be updated from 'pending' state",
          );
        }
        if (u.paymentStatus !== PAYMENT_STATUS.COMPLETED.value) {
          throw new HTTP400Error(
            "Payment status can only be updated to 'completed' for COD orders",
          );
        }
        if (item.logisticsStatus !== LOGISTICS_STATUS.DELIVERED.value) {
          throw new HTTP400Error(
            "COD payment can be completed only after delivery",
          );
        }
        item.paymentStatus = u.paymentStatus;
      }

      if (u.logisticsStatus) {
        if (!canTransitionLogistics(item.logisticsStatus, u.logisticsStatus)) {
          throw new HTTP400Error("Invalid logistics transition");
        }
        item.logisticsStatus = u.logisticsStatus;
      }
    }

    recomputeVendorOrderState(vendorOrder);
    await vendorOrder.save({ session });

    const allItems = order.vendorOrders?.flatMap((vo) => vo.items || []) || [];
    order.status = deriveOrderStatus(allItems);
    await order.save({ session });

    const refunds = await Refund.find({ orderId: order._id })
      .populate("vendorId", "vendorName")
      .lean();

    await session.commitTransaction();
    return transformOrder(order, refunds);
  } catch (e) {
    await session.abortTransaction();
    throw e;
  } finally {
    session.endSession();
  }
};
