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

  updateOrderItemStatus: async (orderId, orderItemId, updateData) => {
    try {
      const response = await apiService.patch(`/orders/${orderId}/items`, {
        orderItemId,
        ...updateData,
      });
      return response.data;
    } catch (error) {
      console.error("Failed to update order item status:", error);
      throw error;
    }
  },
  packVendorOrder: async (vendorOrderId) => {
    try {
      const response = await apiService.post(
        `/orders/vendor-orders/${vendorOrderId}/pack`,
      );
      return response.data;
    } catch (error) {
      console.error("Failed to pack vendor order:", error);
      throw error;
    }
  },

  approveReturn: async (orderId, vendorOrderId, orderItemId, approvedReason) => {
    try {
      const response = await apiService.post(
        `/orders/${orderId}/vendor-orders/${vendorOrderId}/${orderItemId}/return-request/approve`,
        { approvedReason },
      );
      return response.data;
    } catch (error) {
      console.error("Failed to approve return request:", error);
      throw error;
    }
  },

  rejectReturn: async (orderId, vendorOrderId, orderItemId, rejectedReason) => {
    try {
      const response = await apiService.post(
        `/orders/${orderId}/vendor-orders/${vendorOrderId}/${orderItemId}/return-request/reject`,
        { rejectedReason },
      );
      return response.data;
    } catch (error) {
      console.error("Failed to reject return request:", error);
      throw error;
    }
  },
};

export default orderService;
