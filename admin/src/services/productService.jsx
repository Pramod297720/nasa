import apiService from "@/lib/apiService.js";
import { create } from "zustand";

const productService = {
  getProducts: async ({
    page = 1,
    size = 10,
    searchTerm = "",
    sortField = "updatedAt",
    sortOrder = "desc",
    subCategoryId = "",
    brandId = "",
    status = "active",
    vendorId = "",
    deleted = "false",
  } = {}) => {
    try {
      console.log("xcv getProducts called with:", page, size);
      if (deleted === "true") {
        status = "inactive";
      }
      const queryParams = new URLSearchParams({
        page,
        size,
        searchTerm,
        sortField,
        sortOrder,
        subCategoryId,
        brandId,
        vendorId,
        status,
        deleted,
      }).toString();

      const response = await apiService.get(`/products?${queryParams}`);
      return response.data;
    } catch (error) {
      console.error("Failed to fetch products:", error);
      throw error;
    }
  },

  getProductById: async (productId) => {
    try {
      const response = await apiService.get(`/products/${productId}`);
      return response.data;
    } catch (error) {
      console.error("Failed to fetch product by ID:", error);
      throw error;
    }
  },

  createProduct: async (productData) => {
    try {
      const response = await apiService.post("/products", productData);
      return response.data;
    } catch (error) {
      console.error("Failed to create product:", error);
      throw error;
    }
  },

  updateProduct: async (productId, productData) => {
    try {
      const response = await apiService.put(
        `/products/${productId}`,
        productData
      );
      return response.data;
    } catch (error) {
      console.error("Failed to update product:", error);
      throw error;
    }
  },
  deleteProduct: async (productId) => {
    try {
      const response = await apiService.delete(`/products/${productId}`);
      return response.data;
    } catch (error) {
      console.error("Failed to delete product:", error);
      throw error;
    }
  },

  restoreProduct: async (productId) => {
    try {
      const response = await apiService.patch(`/products/restore/${productId}`);
      return response.data;
    } catch (error) {
      console.error("Failed to restore product:", error);
      throw error;
    }
  },
};

export default productService;
