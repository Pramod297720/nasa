import apiService from "./apiService";

const secondHandProductService = {
  // Get all second hand products (matching backend API)
  getSecondHandProducts: async (params = {}) => {
    const {
      page = 1,
      size = 10,
      searchTerm = "",
      sortField = "createdAt",
      sortOrder = "desc",
      condition = "used",
      status = "active",
    } = params;

    const queryParams = new URLSearchParams({
      page: page.toString(),
      size: size.toString(),
      sortField,
      sortOrder,
      condition,
      status,
    });

    if (searchTerm) {
      queryParams.append("searchTerm", searchTerm);
    }

    const response = await apiService.get(
      `/secondHandProducts?${queryParams.toString()}`,
    );
    return response.data;
  },

  // Get second hand product by ID (matching backend API)
  getSecondHandProductById: async (productId) => {
    const response = await apiService.get(`/secondHandProducts/${productId}`);
    return response.data;
  },

  // Get featured second hand products
  getFeaturedSecondHandProducts: async (limit = 6) => {
    const response = await apiService.get(
      `/secondHandProducts?isFeatured=true&size=${limit}&sortField=createdAt&sortOrder=desc`,
    );
    return response.data;
  },
};

export default secondHandProductService;
