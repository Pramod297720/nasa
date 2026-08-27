/* ============================================================
   ORDER & ORDER ITEM LIFECYCLE CONSTANTS (value/label/description)
   ============================================================ */

/* =======================
   ORDER STATUS (AGGREGATE)
   ======================= */
export const ORDER_STATUS = {
    AWAITING_PAYMENT: {
        value: "awaiting_payment",
        label: "Awaiting Payment",
        description: "Order created but payment not completed (ConnectIPS)"
    },
    CONFIRMED: {
        value: "confirmed",
        label: "Confirmed",
        description: "Order confirmed and ready for processing"
    },
    PROCESSING: {
        value: "processing",
        label: "Processing",
        description: "At least one item is being prepared"
    },
    PARTIALLY_DELIVERED: {
        value: "partially_delivered",
        label: "Partially Delivered",
        description: "Some items have been delivered to the customer, while others are still in transit."
    },

    DELIVERED: {
        value: "delivered",
        label: "Delivered",
        description: "All items delivered"
    },
    COMPLETED: {
        value: "completed",
        label: "Completed",
        description: "Delivered and return window closed"
    },
    CANCELLED: {
        value: "cancelled",
        label: "Cancelled",
        description: "Entire order cancelled"
    },

    PARTIALLY_CANCELLED: {
        value: "partially_cancelled",
        label: "Partially Cancelled",
        description: "Some items in the order were cancelled, while the remaining items are still active or being processed."
    },

};
export const ORDER_STATUS_VALUES = Object.values(ORDER_STATUS).map(s => s.value);

/* =======================
   ORDER ITEM STATUS
   ======================= */
export const ORDER_ITEM_STATUS = {
    PENDING: {
        value: "pending",
        label: "Pending",
        description: "Item created but not yet confirmed"
    },

    CONFIRMED: {
        value: "confirmed",
        label: "Confirmed",
        description: "Item confirmed after payment"
    },

    PACKED: {
        value: "packed",
        label: "Packed",
        description: "Item packed by vendor"
    },

    PROCESSING: {
        value: "processing",
        label: "Processing",
        description: "Item is being processed by vendor"
    },

    IN_TRANSIT: {
        value: "in_transit",
        label: "In Transit",
        description: "Item is on the way to the customer"
    },

    SHIPPED: {
        value: "shipped",
        label: "Shipped",
        description: "Item has been shipped"
    },

    OUT_FOR_DELIVERY: {
        value: "out_for_delivery",
        label: "Out for Delivery",
        description: "Item is out for delivery to customer"
    },

    DELIVERED: {
        value: "delivered",
        label: "Delivered",
        description: "Item delivered to customer"
    },

    CANCELLED: {
        value: "cancelled",
        label: "Cancelled",
        description: "Item cancelled before delivery"
    },

    COMPLETED: {
        value: "completed",
        label: "Completed",
        description: "Delivered and closed with no further action"
    }
};

export const ORDER_ITEM_STATUS_VALUES =
    Object.values(ORDER_ITEM_STATUS).map(s => s.value);

/* =======================
   PAYMENT STATUS
   ======================= */
export const PAYMENT_STATUS = {
    ABANDONED: {
        value: "abandoned",
        label: "Abandoned",
        description: "Payment process started but not completed (e.g. user left ConnectIPS)"
    },
    PENDING: {
        value: "pending",
        label: "Pending",
        description: "Payment not completed (COD unpaid or IPS not paid yet)"
    },
    INITIATED: {
        value: "initiated",
        label: "Initiated",
        description: "ConnectIPS payment started"
    },
    PARTIALLY_PAID: {
        value: "partially_paid",
        label: "Partially Paid",
        description: "Partial payment received (COD partial delivery)"
    },
    COMPLETED: {
        value: "completed",
        label: "Completed",
        description: "Payment fully completed"
    },
    FAILED: {
        value: "failed",
        label: "Failed",
        description: "Payment failed"
    },
    PENDING_REFUND: {
        value: "pending_refund",
        label: "Pending Refund",
        description: "Pending Refund"
    },
    REFUNDED: {
        value: "refunded",
        label: "Refunded",
        description: "Payment refunded"
    },
    PARTIALLY_REFUNDED: {
        value: "partially_refunded",
        label: "Partially Refunded",
        description: "Partial payment refunded"
    }
};
export const PAYMENT_STATUS_VALUES = Object.values(PAYMENT_STATUS).map(s => s.value);

/* =======================
   LOGISTICS STATUS
   ======================= */
export const LOGISTICS_STATUS = {
    PENDING: {
        value: "pending",
        label: "Pending",
        description: "Item not yet processed for shipping"
    },
    PACKED: {
        value: "packed",
        label: "Packed",
        description: "Item packed and ready for shipment"
    },
    IN_TRANSIT: {
        value: "in_transit",
        label: "In Transit",
        description: "Item is on the way to the customer"
    },
    OUT_FOR_DELIVERY: {
        value: "out_for_delivery",
        label: "Out for Delivery",
        description: "Item is with courier and out for delivery"
    },
    DELIVERED: {
        value: "delivered",
        label: "Delivered",
        description: "Item delivered to customer"
    },
    FAILED: {
        value: "failed",
        label: "Failed",
        description: "Delivery attempt failed"
    }
};
export const LOGISTICS_STATUS_VALUES = Object.values(LOGISTICS_STATUS).map(s => s.value);


export const NCM_ORDER_STATUS = {
    PICKUP_COMPLETED: {
        value: "pickup_completed",
        label: "Pickup Completed",
        description: "Item has been handed to logistics"
    },
    SENT_FOR_DELIVERY: {
        value: "sent_for_delivery",
        label: "Sent for Delivery",
        description: "Item has been sent out for delivery."
    },
    ORDER_DISPATCHED: {
        value: "order_dispatched",
        label: "Order Dispatched",
        description: "Item has been dispatched from origin branch and is on the way to destination branch."
    },
    ORDER_ARRIVED: {
        value: "order_arrived",
        label: "Order Arrived",
        description: "Item has arrived at destination branch and is awaiting last-mile delivery."
    },
    DELIVERY_COMPLETED: {
        value: "delivery_completed",
        label: "Delivery Completed",
        description: "Item has been successfully delivered to customer"
    }
}

export const NCM_ORDER_EVENT_TO_INTERNAL_STATUS = {
    pickup_completed: LOGISTICS_STATUS.IN_TRANSIT,
    sent_for_delivery: LOGISTICS_STATUS.IN_TRANSIT,
    order_dispatched: LOGISTICS_STATUS.IN_TRANSIT,
    order_arrived: LOGISTICS_STATUS.IN_TRANSIT,
    delivery_completed: LOGISTICS_STATUS.DELIVERED
};

export const LOGISTICS_TO_ORDER_STATUS = {

    in_transit: ORDER_STATUS.PROCESSING.value,
    out_for_delivery: ORDER_STATUS.PROCESSING.value,
    delivered: ORDER_STATUS.DELIVERED.value
};

/* =======================
   PAYMENT METHOD
   ======================= */
export const PAYMENT_METHOD = {
    COD: {
        value: "cod",
        label: "Cash on Delivery",
        description: "Payment collected on delivery"
    },
    CONNECT_IPS: {
        value: "connect_ips",
        label: "ConnectIPS",
        description: "Online payment via ConnectIPS"
    }
};
export const PAYMENT_METHOD_VALUES = Object.values(PAYMENT_METHOD).map(s => s.value);

/* =======================
   CANCELLATION FLOW
   ======================= */
export const CANCELLATION_STATUS = {
    REQUESTED: {
        value: "requested",
        label: "Requested",
        description: "Cancellation requested"
    },
    APPROVED: {
        value: "approved",
        label: "Approved",
        description: "Cancellation approved"
    },
    REJECTED: {
        value: "rejected",
        label: "Rejected",
        description: "Cancellation rejected"
    },
    COMPLETED: {
        value: "completed",
        label: "Completed",
        description: "Cancellation completed"
    }
};
export const CANCELLATION_STATUS_VALUES = Object.values(CANCELLATION_STATUS).map(s => s.value);

/* =======================
   RETURN FLOW
   ======================= */
export const RETURN_STATUS = {
    REQUESTED: {
        value: "requested",
        label: "Requested",
        description: "Return requested by customer"
    },
    APPROVED: {
        value: "approved",
        label: "Approved",
        description: "Return approved"
    },
    PICKED_UP: {
        value: "picked_up",
        label: "Picked Up",
        description: "Item picked up by courier"
    },
    RECEIVED: {
        value: "received",
        label: "Received",
        description: "Returned item received at warehouse"
    },
    REFUNDED: {
        value: "refunded",
        label: "Refunded",
        description: "Refund processed for returned item"
    },
    REJECTED: {
        value: "rejected",
        label: "Rejected",
        description: "Return request rejected"
    }
};
export const RETURN_STATUS_VALUES = Object.values(RETURN_STATUS).map(s => s.value);

/* =======================
   EXCHANGE FLOW
   ======================= */
export const EXCHANGE_STATUS = {
    REQUESTED: {
        value: "requested",
        label: "Requested",
        description: "Exchange requested by customer"
    },
    APPROVED: {
        value: "approved",
        label: "Approved",
        description: "Exchange approved"
    },
    SHIPPED_REPLACEMENT: {
        value: "shipped_replacement",
        label: "Shipped Replacement",
        description: "Replacement item shipped to customer"
    },
    COMPLETED: {
        value: "completed",
        label: "Completed",
        description: "Exchange completed successfully"
    },
    REJECTED: {
        value: "rejected",
        label: "Rejected",
        description: "Exchange request rejected"
    }
};
export const EXCHANGE_STATUS_VALUES = Object.values(EXCHANGE_STATUS).map(s => s.value);
