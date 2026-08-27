import apiService from "@/lib/apiService.js";

const productService = {
  getProducts: async ({
    page = 1,
    size = 10,
    searchTerm = "",
    sortField = "subCategoryId",
    sortOrder = "asc",
    vendorId = "",
    subCategoryId = "",
    brandId = "",
    status = "active",
  } = {}) => {
    try {
      const queryParams = new URLSearchParams({
        page,
        size,
        searchTerm,
        sortField,
        sortOrder,
        vendorId,
        subCategoryId,
        status,
        brandId,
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
};

export default productService;
