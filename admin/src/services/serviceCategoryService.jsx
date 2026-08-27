import apiService from "@/lib/apiService.js";

const serviceCategoryService = {
  getServiceCategory: async ({
    page = 1,
    size = 10,
    searchTerm = "",
    status = "",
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

      const response = await apiService.get(
        `/servicecategories?${params.toString()}`
      );
      return response.data;
    } catch (error) {
      console.error("Failed to fetch service categories:", error);
      throw error;
    }
  },
  createServiceCategory: async (data) => {
    try {
      const response = await apiService.post(`/servicecategories`, data);
      return response.data;
    } catch (error) {
      console.error("Failed to create service category:", error);
      throw error;
    }
  },
  updateServiceCategory: async (id, data) => {
    try {
      const response = await apiService.put(`/servicecategories/${id}`, data);
      return response.data;
    } catch (error) {
      console.error("Failed to update service category:", error);
      throw error;
    }
  },
  deleteServiceCategory: async (id, type = "soft") => {
    try {
      const response = await apiService.delete(
        `/servicecategories/${id}?type=${type}`
      );
      return response.data;
    } catch (error) {
      console.error("Failed to delete service category:", error);
      throw error;
    }
  },
  getServiceCategoryById: async (id) => {
    try {
      const response = await apiService.get(`/servicecategories/${id}`);
      return response.data;
    } catch (error) {
      console.error("Failed to fetch service category by ID:", error);
      throw error;
    }
  },
  getServiceSubCategoriesById: async (id, page = 1, size = 10) => {
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        size: size.toString(),
      });
      console.log("id:", id);
      console.log("Fetching sub-categories with params:", params.toString());

      const response = await apiService.get(
        `/servicecategories/${id}/service-subcategories?${params.toString()}`
      );
      return response.data;
    } catch (error) {
      console.error("Failed to fetch subcategory by ID:", error);
      throw error;
    }
  },
  restoreSubCategory: async (id) => {
    try {
      const response = await apiService.patch(
        `/servicecategories/restore/${id}`
      );
      return response.data;
    } catch (error) {
      console.error("Failed to restore service sub-category:", error);
      throw error;
    }
  },
};

export default serviceCategoryService;
