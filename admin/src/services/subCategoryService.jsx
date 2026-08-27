import apiService from "@/lib/apiService.js";

const subCategoryService = {
  getSubCategories: async ({
    page = 1,
    size = 10,
    searchTerm = "",
    status = "all",
    sortField = "createdAt",
    sortOrder = "desc",
    deleted = "false",
  }) => {
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        size: size.toString(),
        sortField,
        sortOrder,
        deleted,
      });

      if (searchTerm) {
        params.append("searchTerm", searchTerm);
      }

      if (status !== "deleted" && status) {
        params.append("status", status);
      }

      const response = await apiService.get(`/subcategories?${params}`);
      return response.data;
    } catch (error) {
      console.error("Failed to fetch sub-categories:", error);
      throw error;
    }
  },

  createSubCategory: async (subCategoryData) => {
    try {
      const response = await apiService.post("/subcategories", subCategoryData);
      return response.data;
    } catch (error) {
      console.error("Failed to create sub-category:", error);
      throw error;
    }
  },

  updateSubCategory: async (id, subCategoryData) => {
    try {
      const response = await apiService.put(
        `/subcategories/${id}`,
        subCategoryData
      );
      return response.data;
    } catch (error) {
      console.error("Failed to update sub-category:", error);
      throw error;
    }
  },

  deleteSubCategory: async (id, deleteType = "soft") => {
    try {
      const response = await apiService.delete(`/subcategories/${id}`, {
        params: { type: deleteType },
      });
      return response.data;
    } catch (error) {
      console.error("Failed to delete sub-category:", error);
      throw error;
    }
  },
  restoreSubCategory: async (id) => {
    try {
      const response = await apiService.patch(`/subcategories/${id}/restore`);
      return response.data;
    } catch (error) {
      console.error("Failed to restore sub-category:", error);
      throw error;
    }
  },
  getSubCategoryById: async (id) => {
    try {
      const response = await apiService.get(`/subcategories/${id}`);
      return response.data;
    } catch (error) {
      console.error("Failed to fetch sub-category:", error);
      throw error;
    }
  },
};

export default subCategoryService;
