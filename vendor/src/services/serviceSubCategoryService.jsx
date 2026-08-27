import apiService from "@/lib/apiService.js";

const serviceSubCategoryService = {
  getServiceSubCategories: async ({
    page = 1,
    size = 10,
    searchTerm = "",
    status = "all",
    sortField = "createdAt",
    sortOrder = "desc",
  }) => {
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

      const response = await apiService.get(`/service-subcategories?${params}`);
      return response.data;
    } catch (error) {
      console.error("Failed to fetch sub-categories:", error);
      throw error;
    }
  },

  getSubCategoryById: async (id) => {
    try {
      const response = await apiService.get(`/service-subcategories/${id}`);
      return response.data;
    } catch (error) {
      console.error("Failed to fetch service sub-category:", error);
      throw error;
    }
  },
};

export default serviceSubCategoryService;
