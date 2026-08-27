import apiService from "./apiService";

const wishlistService = {
  // Get paginated and filtered wishlist items for the current user (matching backend API)
  getWishlist: async ({ page = 1, limit = 12, filters = {} } = {}) => {
    const params = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
    });

    // Add search parameter if it exists
    if (filters.search && filters.search.trim()) {
      const searchQuery = filters.search.trim().toLowerCase();
      params.append("search", searchQuery);
    }

    // Add other filter parameters
    if (filters.category) params.append("category", filters.category);
    if (filters.minPrice) params.append("minPrice", filters.minPrice);
    if (filters.maxPrice) params.append("maxPrice", filters.maxPrice);
    if (filters.sort) params.append("sort", filters.sort);

    // Get the user's wishlist with populated products
    console.log("Fetching wishlist for current user");
    const response = await apiService.get(`/wishlists?${params.toString()}`);

    // Handle the response based on the backend structure
    let wishlistData = response.data;

    // If the response is an array, it's the list of products
    if (Array.isArray(wishlistData)) {
      return {
        products: wishlistData,
        total: wishlistData.length,
        totalPages: Math.ceil(wishlistData.length / limit),
      };
    }

    // If the response has a data property, use that
    if (wishlistData.data) {
      // Ensure we have the correct structure for the frontend
      return {
        products: Array.isArray(wishlistData.data.products)
          ? wishlistData.data.products
          : wishlistData.data || [],
        total: wishlistData.data.total || 0,
        totalPages:
          wishlistData.data.totalPages ||
          Math.ceil((wishlistData.data.total || 0) / limit) ||
          1,
      };
    }

    // Default return if structure is unexpected
    return {
      products: [],
      total: 0,
      totalPages: 1,
    };
  },

  // Add product to wishlist (matching backend API)
  addToWishlist: async (productId) => {
    const response = await apiService.post(`/wishlists`, { productId });
    if (response.data && response.data.success) {
      // Update local storage if user is not authenticated
      if (!localStorage.getItem("token")) {
        const wishlist = JSON.parse(
          localStorage.getItem("wishlist") || '{"products":[]}',
        );
        if (!wishlist.products.includes(productId)) {
          wishlist.products.push(productId);
          localStorage.setItem("wishlist", JSON.stringify(wishlist));
        }
      }

      // Notify all components that wishlist was updated
      window.dispatchEvent(new Event("wishlistUpdated"));

      return response.data;
    }
    throw new Error(response.data?.message || "Failed to add to wishlist");
  },

  // Check if product is in wishlist (matching backend API)
  checkProductInWishlist: async (productId) => {
    try {
      const response = await apiService.get(`/wishlists/check/${productId}`);
      if (response.data) {
        return response.data;
      }
      return { inWishlist: false };
    } catch (error) {
      // Guests use the local wishlist. A 401 is expected when no session exists.
      if (error?.response?.status !== 401) {
        console.error("Failed to check product in wishlist:", error);
      }
      return { inWishlist: false };
    }
  },

  // Remove product from wishlist (matching backend API)
  removeFromWishlist: async (productId) => {
    const response = await apiService.delete(`/wishlists/${productId}`);
    if (response.data && response.data.success) {
      // Update local storage if user is not authenticated
      if (!localStorage.getItem("token")) {
        const wishlist = JSON.parse(
          localStorage.getItem("wishlist") || '{"products":[]}',
        );
        wishlist.products = wishlist.products.filter((id) => id !== productId);
        localStorage.setItem("wishlist", JSON.stringify(wishlist));
      }

      // Notify all components that wishlist was updated
      window.dispatchEvent(new Event("wishlistUpdated"));

      return response.data;
    }
    throw new Error(response.data?.message || "Failed to remove from wishlist");
  },

  // Sync local wishlist with server (matching backend API)
  syncWishlistWithLocalStorage: async () => {
    try {
      // Get local wishlist
      const localWishlist = JSON.parse(
        localStorage.getItem("wishlist") || '{"products":[]}',
      );
      const localProductIds = localWishlist.products || [];

      if (localProductIds.length === 0) {
        // If local wishlist is empty, just fetch the server wishlist
        const serverWishlist = await wishlistService.getWishlist();
        return serverWishlist;
      }

      // Sync with server
      const response = await apiService.post("/wishlists/sync", {
        productIds: localProductIds,
      });

      // Update local storage with the merged wishlist from server
      if (response.data?.data?.products) {
        const serverProductIds = response.data.data.products.map(
          (p) => p._id || p,
        );
        localStorage.setItem(
          "wishlist",
          JSON.stringify({ products: serverProductIds }),
        );
      }

      return response.data;
    } catch (error) {
      console.error("Failed to sync wishlist with local storage:", error);
      // If sync fails, clear local wishlist to prevent data inconsistency
      localStorage.removeItem("wishlist");
      throw error;
    }
  },

  // Sync server wishlist to local storage (matching backend API)
  syncServerWishlistToLocal: async () => {
    try {
      const response = await apiService.get("/wishlists");
      if (response.data?.data?.products) {
        const productIds = response.data.data.products.map((p) => p._id || p);
        localStorage.setItem(
          "wishlist",
          JSON.stringify({ products: productIds }),
        );
        return productIds;
      }
      return [];
    } catch (error) {
      console.error("Failed to sync server wishlist to local:", error);
      return [];
    }
  },

  // Local storage methods (for non-authenticated users)
  localAddToWishlist: (productId) => {
    const wishlist = JSON.parse(
      localStorage.getItem("wishlist") || '{"products":[]}',
    );
    if (!wishlist.products.includes(productId)) {
      wishlist.products.push(productId);
      localStorage.setItem("wishlist", JSON.stringify(wishlist));
      // Notify all components that wishlist was updated
      wishlistService.notifyWishlistUpdated();
    }
  },

  localRemoveFromWishlist: (productId) => {
    const wishlist = JSON.parse(
      localStorage.getItem("wishlist") || '{"products":[]}',
    );
    const initialLength = wishlist.products.length;
    wishlist.products = wishlist.products.filter((id) => id !== productId);
    if (wishlist.products.length !== initialLength) {
      localStorage.setItem("wishlist", JSON.stringify(wishlist));
      // Notify all components that wishlist was updated
      wishlistService.notifyWishlistUpdated();
    }
  },

  localClearWishlist: () => {
    const hadItems = localStorage.getItem("wishlist") !== null;
    localStorage.removeItem("wishlist");
    if (hadItems) {
      // Only notify if there were items to clear
      wishlistService.notifyWishlistUpdated();
    }
  },

  localGetWishlist: () => {
    return JSON.parse(localStorage.getItem("wishlist")) || { products: [] };
  },

  localCheckProductInWishlist(productId) {
    const wishlist = JSON.parse(
      localStorage.getItem("wishlist") || '{"products":[]}',
    );
    return wishlist.products.includes(productId);
  },

  // Get wishlist count (matching cartService pattern)
  getWishlistCount: async () => {
    try {
      const response = await apiService.get("/wishlists/count");
      // Return just the count number to match cartService pattern
      return response?.data?.data?.count || 0;
    } catch (error) {
      console.error("Error fetching wishlist count:", error);
      // Check local storage if not authenticated
      try {
        const localWishlist = JSON.parse(
          localStorage.getItem("wishlist") || '{"products":[]}',
        );
        return localWishlist.products?.length || 0;
      } catch (e) {
        return 0;
      }
    }
  },

  // Notify components that wishlist was updated
  notifyWishlistUpdated: () => {
    // Dispatch a custom event that components are listening for
    window.dispatchEvent(new Event("wishlistUpdated"));
  },
};

export default wishlistService;
