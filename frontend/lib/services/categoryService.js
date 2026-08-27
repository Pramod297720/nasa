import apiService from "./apiService";

const categoryService = {
  // Get categories with filters (matching backend API)
  getCategories: async (params = {}) => {
    const {
      page = 1,
      size = 100,
      searchTerm = "",
      status = "",
      sortField = "listingOrder",
      sortOrder = "asc",
    } = params;

    const queryParams = new URLSearchParams({
      page: page.toString(),
      size: size.toString(),
      sortField,
      sortOrder,
    });

    if (searchTerm) {
      queryParams.append("searchTerm", searchTerm);
    }

    if (status) {
      queryParams.append("status", status);
    }

    const response = await apiService.get(
      `/categories?${queryParams.toString()}`,
    );
    return response.data;
  },

  // Get category by ID
  getCategoryById: async (categoryId) => {
    const response = await apiService.get(`/categories/${categoryId}`);
    return response.data;
  },

  // Get subcategories by category ID
  getSubCategoriesByCategory: async (categoryId) => {
    const response = await apiService.get(
      `/categories/${categoryId}/subcategories`,
    );
    return response.data;
  },

  // Get subcategories by multiple category IDs
  getSubcategoriesByIds: async (ids = [], page = 1, size = 10) => {
    const params = new URLSearchParams({
      page: page.toString(),
      size: size.toString(),
    });

    const hasCategoryIds = ids.length > 0;
    if (hasCategoryIds) params.append("ids", ids.join(","));

    const endpoint = hasCategoryIds
      ? "/categories/subcategories"
      : "/subcategories";
    const response = await apiService.get(`${endpoint}?${params.toString()}`);
    return response.data;
  },
};

export default categoryService;
