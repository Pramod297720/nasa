import apiService from "@/lib/apiService.js";

const orderService = {
  getOrders: async ({
    page = 1,
    pageSize = 10,
    sortOrder = "desc",
    vendor = "",
    customer = "",
    product = "",
    orderStatus = "",
    paymentStatus = "",
    logisticsStatus = "",
    search = "",
  } = {}) => {
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        pageSize: pageSize.toString(),
        sortOrder,
      });

      if (vendor) {
        params.append("vendor", vendor);
      }

      if (customer) {
        params.append("customer", customer);
      }

      if (product) {
        params.append("product", product);
      }

      if (orderStatus) {
        params.append("orderStatus", orderStatus);
      }

      if (paymentStatus) {
        params.append("paymentStatus", paymentStatus);
      }

      if (logisticsStatus) {
        params.append("logisticsStatus", logisticsStatus);
      }

      if (search) {
        params.append("search", search);
      }

      const response = await apiService.get(`/orders?${params.toString()}`);
      return response.data;
    } catch (error) {
      console.error("Failed to fetch orders:", error);
      throw error;
    }
  },
  getOrderById: async (orderId) => {
    try {
      const response = await apiService.get(`/orders/${orderId}`);
      return response.data;
    } catch (error) {
      console.error("Failed to fetch order by ID:", error);
      throw error;
    }
  },
  getOrderConstants: async (type) => {
    try {
      const response = await apiService.get(`/orders/constants/${type}`);
      return response.data;
    } catch (error) {
      console.log("Failed to fetch constant of type ", type, ": ", error);
      throw error;
    }
  },

  updateMainOrderStatus: async (orderId, status) => {
    try {
      const response = await apiService.patch(`/orders/${orderId}/status`, {
        status,
      });
      return response.data;
    } catch (error) {
      console.error("Failed to update main order status:", error);
      throw error;
    }
  },

  updateVendorOrderStatus: async (orderId, vendorOrderId, status) => {
    try {
      const response = await apiService.patch(
        `/orders/${orderId}/vendor-orders/${vendorOrderId}/status`,
        { status },
      );
      return response.data;
    } catch (error) {
      console.error("Failed to update vendor order status:", error);
      throw error;
    }
  },

  updateOrderItemLogisticsStatus: async (
    orderId,
    vendorOrderId,
    orderItemId,
    logisticsStatus,
  ) => {
    try {
      const response = await apiService.patch(
        `/orders/${orderId}/vendor-orders/${vendorOrderId}/order-items/${orderItemId}/logistics-status`,
        { logisticsStatus },
      );
      return response.data;
    } catch (error) {
      console.error("Failed to update order item logistics status:", error);
      throw error;
    }
  },

  updateOrderItemPaymentStatus: async (
    orderId,
    vendorOrderId,
    orderItemId,
    paymentStatus,
  ) => {
    try {
      const response = await apiService.patch(
        `/orders/${orderId}/vendor-orders/${vendorOrderId}/order-items/${orderItemId}/payment-status`,
        { paymentStatus },
      );
      return response.data;
    } catch (error) {
      console.error("Failed to update order item payment status:", error);
      throw error;
    }
  },

  getRefundsByOrder: async (orderId) => {
    try {
      const response = await apiService.get(`/orders/${orderId}/refunds`);
      return response.data;
    } catch (error) {
      console.error("Failed to get refunds by order id:", error);
      throw error;
    }
  },

  processRefund: async (orderId, refundData) => {
    try {
      const response = await apiService.patch(
        `/orders/${orderId}/refunds/${refundData.refundId}`,
        refundData,
      );
      return response.data;
    } catch (error) {
      console.error("Failed to process refund:", error);
      throw error;
    }
  },
};

export default orderService;
