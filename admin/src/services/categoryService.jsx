import apiService from "@/lib/apiService.js";

const categoryService = {
  getCategories: async ({
    page = 1,
    size = 10,
    searchTerm = "",
    status = "",
    sortField = "listingOrder",
    sortOrder = "asc",
    deleted = "false",
  }) => {
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        size: size.toString(),
        sortField,
        sortOrder,
        deleted: deleted,
      });

      if (searchTerm) {
        params.append("searchTerm", searchTerm);
      }
      if (status !== "deleted" && status) {
        params.append("status", status);
      }

      const response = await apiService.get(`/categories?${params.toString()}`);
      return response.data;
    } catch (error) {
      console.error("Failed to fetch categories:", error);
      throw error;
    }
  },
  createCategory: async (data) => {
    try {
      const response = await apiService.post(`/categories`, data);
      return response.data;
    } catch (error) {
      console.error("Failed to create category:", error);
      throw error;
    }
  },
  updateCategory: async (id, data) => {
    try {
      console.log("Updating category with ID:", id, "and data:", data);
      const response = await apiService.put(`/categories/${id}`, data);
      return response.data;
    } catch (error) {
      console.error("Failed to update category:", error);
      throw error;
    }
  },
  deleteCategory: async (id, type = "soft") => {
    try {
      const response = await apiService.delete(
        `/categories/${id}?type=${type}`
      );
      return response.data;
    } catch (error) {
      console.error("Failed to delete category:", error);
      throw error;
    }
  },
  restoreCategory: async (id) => {
    try {
      const response = await apiService.patch(`/categories/restore/${id}`);
      return response.data;
    } catch (error) {
      console.error("Failed to restore category:", error);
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
