import apiService from "@/lib/apiService.js";

const serviceSubCategoryService = {
  getServiceSubCategories: async ({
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
  createSubCategory: async (subCategoryData) => {
    try {
      const response = await apiService.post(
        "/service-subcategories",
        subCategoryData
      );
      return response.data;
    } catch (error) {
      console.error("Failed to create service sub-category:", error);
      throw error;
    }
  },
  updateSubCategory: async (id, subCategoryData) => {
    try {
      const response = await apiService.put(
        `/service-subcategories/${id}`,
        subCategoryData
      );
      return response.data;
    } catch (error) {
      console.error("Failed to update service sub-category:", error);
      throw error;
    }
  },
  deleteSubCategory: async (id, deleteType = "soft") => {
    try {
      const response = await apiService.delete(`/service-subcategories/${id}`, {
        params: { type: deleteType },
      });
      return response.data;
    } catch (error) {
      console.error("Failed to delete service sub-category:", error);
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
  restoreSubCategory: async (id) => {
    try {
      const response = await apiService.patch(
        `/service-subcategories/restore/${id}`
      );
      return response.data;
    } catch (error) {
      console.error("Failed to restore service sub-category:", error);
      throw error;
    }
  },
};

export default serviceSubCategoryService;
