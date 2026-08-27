import apiService from "./apiService";

const notifyCartUpdated = () => {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("cartUpdated"));
  }
};

const cartService = {
  // Get cart items (matching backend API)
  getCart: async () => {
    const response = await apiService.get("/carts");
    // The backend returns { success, message, data }
    // Where data is already the items array
    return response?.data?.data || [];
  },

  // Get cart count
  getCartCount: async () => {
    const response = await apiService.get("/carts/item-count");
    return response?.data?.data?.itemCount || 0;
  },

  // Validate cart items (check stock, prices, availability)
  validateCart: async () => {
    const response = await apiService.get("/carts/validate");
    return response?.data?.data || response?.data;
  },

  // Add product to cart (matching backend API)
  addToCart: async (productId, quantity = 1, variantId = null) => {
    const payload = { productId, quantity };
    if (variantId) {
      payload.variantId = variantId;
    }
    const response = await apiService.post("/carts", payload);
    notifyCartUpdated();
    // Return the updated cart items
    console.log("Add to cart response:", response.data);
    return response?.data?.data || [];
  },

  // Remove product from cart (matching backend API)
  removeFromCart: async (productId, variantId = null) => {
    const url = variantId
      ? `/carts/${productId}/${variantId}`
      : `/carts/${productId}`;
    const response = await apiService.delete(url);
    notifyCartUpdated();
    return response?.data?.data || [];
  },

  // Update cart item quantity (matching backend API)
  updateCartItem: async (productId, quantity, variantId = null) => {
    const payload = { productId, quantity };
    if (variantId) {
      payload.variantId = variantId;
    }
    const response = await apiService.patch("/carts", payload);
    notifyCartUpdated();
    return response?.data?.data || [];
  },

  // Clear all cart items (matching backend API)
  clearCart: async () => {
    const response = await apiService.delete("/carts/clear/all");
    notifyCartUpdated();
    return response?.data?.data || [];
  },
};

export default cartService;
