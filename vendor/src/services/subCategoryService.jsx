import apiService from "@/lib/apiService.js";

const subCategoryService = {
  getSubCategories: async ({
    page = 1,
    size = 10,
    searchTerm,
    sortField = "name",
    sortOrder = "desc",
    status = "active",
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

      const response = await apiService.get(
        `/subcategories?${params.toString()}`
      );

      return response.data;
    } catch (error) {
      console.error("Failed to fetch sub-categories:", error);
      throw error;
    }
  },
};

export default subCategoryService;
