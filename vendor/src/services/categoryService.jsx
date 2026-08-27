import apiService from "@/lib/apiService.js";

const categoryService = {
  getCategory: async (
    page = 1,
    size = 10,
    searchTerm = "",
    status = "",
    sortField = "createdAt",
    sortOrder = "desc"
  ) => {
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        size: size.toString(),
        sortField,
        sortOrder,
      });

      if (searchTerm) {
        params.append("searchTerm", searchTerm);
      }

      if (status) {
        params.append("status", status);
      }

      const response = await apiService.get(`/categories?${params.toString()}`);
      return response.data;
    } catch (error) {
      console.error("Failed to fetch categories:", error);
      throw error;
    }
  },

  getCategoryById: async (id) => {
    try {
      const response = await apiService.get(`/categories/${id}`);
      return response.data;
    } catch (error) {
      console.error("Failed to fetch category by ID:", error);
      throw error;
    }
  },

  getSubcategoriesByIds: async (ids = [], page = 1, size = 10) => {
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        size: size.toString(),
      });

      if (ids.length > 0) {
        params.append("ids", ids.join(","));
      }

      const response = await apiService.get(
        `/categories/subcategories?${params.toString()}`
      );
      return response.data;
    } catch (error) {
      console.error("Failed to fetch subcategories by IDs:", error);
      throw error;
    }
  },
};

export default categoryService;
