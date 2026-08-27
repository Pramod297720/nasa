import apiService from "./apiService";

const orderService = {
  // Get order by ID
  getOrderById: async (orderId) => {
    try {
      const response = await apiService.get(`/orders/${orderId}`);
      return response.data;
    } catch (error) {
      console.error("Error fetching order:", error);
      throw error;
    }
  },

  // Create new order
  createOrder: async (orderData) => {
    try {
      const response = await apiService.post("/orders", orderData);
      return response.data;
    } catch (error) {
      console.error("Error creating order:", error);
      throw error;
    }
  },

  // Calculate shipping charges
  calculateShippingCharges: async (shippingAddress) => {
    try {
      const scopedItems = Array.isArray(shippingAddress.items) && shippingAddress.items.length
        ? `&items=${encodeURIComponent(JSON.stringify(shippingAddress.items))}`
        : "";
      const response = await apiService.get(
        `/orders/shipping-charges?provinceId=${encodeURIComponent(shippingAddress.province)}&districtId=${encodeURIComponent(shippingAddress.district)}&municipalityId=${encodeURIComponent(shippingAddress.municipality)}&areaId=${encodeURIComponent(shippingAddress.area || "")}&landmark=${encodeURIComponent(shippingAddress.landmark || "")}${scopedItems}`,
      );
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Cancel order
  cancelOrder: async (orderId) => {
    try {
      const response = await apiService.patch(`/orders/${orderId}/cancel`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Create payment for order
  createPayment: async (orderId) => {
    try {
      const response = await apiService.post(`/orders/${orderId}/payments`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  verifyPayment: async (txnId) => {
    const response = await apiService.patch(
      `/orders/payments/verify?txnid=${encodeURIComponent(txnId)}`,
    );
    return response.data;
  },

  // Get order constants (payment methods, etc.)
  getOrderConstants: async (type) => {
    try {
      const response = await apiService.get(`/orders/constants/${type}`);
      return response.data;
    } catch (error) {
      console.error("Error fetching order constants:", error);
      throw error;
    }
  },

  // Get user orders
  getUserOrders: async (params = {}) => {
    try {
      const response = await apiService.get("/orders", { params });
      return response.data;
    } catch (error) {
      console.error("Error fetching user orders:", error);
      throw error;
    }
  },

  // Update order status
  updateOrderStatus: async (orderId, statusData) => {
    try {
      const response = await apiService.patch(`/orders/${orderId}/status`, statusData);
      return response.data;
    } catch (error) {
      console.error("Error updating order status:", error);
      throw error;
    }
  },

  // Track order
  trackOrder: async (orderId) => {
    try {
      const response = await apiService.get(`/orders/${orderId}/track`);
      return response.data;
    } catch (error) {
      console.error("Error tracking order:", error);
      throw error;
    }
  },
};

export default orderService;
