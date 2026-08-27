// src/services/secondHandProductService.js
import apiService from "@/lib/apiService.js";

const secondHandProductService = {
  // ✅ Get all second-hand products
  getProducts: async ({
    page = 1,
    size = 10,
    searchTerm = "",
    sortField = "createdAt",
    sortOrder = "desc",
    subCategoryId = "",
    brandId = "",
    categoryId = "",
    status = "active",
    condition = "",
    minPrice = "",
    maxPrice = "",
    isFeatured = "",
    deleted = "false",
  } = {}) => {
    try {
      const queryParams = new URLSearchParams({
        page,
        size,
        searchTerm,
        sortField,
        sortOrder,
        subCategoryId,
        brandId,
        categoryId,
        status,
        condition,
        minPrice,
        maxPrice,
        deleted,
        isFeatured,
      }).toString();

      const response = await apiService.get(
        `/second-hand-products?${queryParams}`
      );
      return response.data;
    } catch (error) {
      console.error("Failed to fetch second-hand products:", error);
      throw error;
    }
  },

  // ✅ Get a single second-hand product by ID
  getProductById: async (productId) => {
    try {
      const response = await apiService.get(
        `/second-hand-products/${productId}`
      );
      return response.data;
    } catch (error) {
      console.error("Failed to fetch second-hand product by ID:", error);
      throw error;
    }
  },

  // ✅ Create a new second-hand product
  createProduct: async (productData) => {
    try {
      const response = await apiService.post(
        "/second-hand-products",
        productData
      );
      return response.data;
    } catch (error) {
      console.error("Failed to create second-hand product:", error);
      throw error;
    }
  },

  // ✅ Update a second-hand product
  updateProduct: async (productId, productData) => {
    try {
      const response = await apiService.put(
        `/second-hand-products/${productId}`,
        productData
      );
      return response.data;
    } catch (error) {
      console.error("Failed to update second-hand product:", error);
      throw error;
    }
  },

  // ✅ Delete a second-hand product
  deleteProduct: async (productId, type = "soft") => {
    try {
      const response = await apiService.delete(
        `/second-hand-products/${productId}?type=${type}`
      );
      return response.data;
    } catch (error) {
      console.error("Failed to delete second-hand product:", error);
      throw error;
    }
  },
};

export default secondHandProductService;
