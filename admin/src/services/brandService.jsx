import apiService from "@/lib/apiService.js";

const brandService = {
  getBrands: async ({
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

      if (status !== "deleted" && status) {
        params.append("status", status);
      }

      const response = await apiService.get(`/brands?${params.toString()}`);
      return response.data;
    } catch (error) {
      console.error("Failed to fetch brands:", error);
      throw error;
    }
  },
  createBrand: async (data) => {
    try {
      const response = await apiService.post(`/brands`, data);
      return response.data;
    } catch (error) {
      console.error("Failed to create brand:", error);
      throw error;
    }
  },
  updateBrand: async (id, data) => {
    try {
      const response = await apiService.put(`/brands/${id}`, data);
      return response.data;
    } catch (error) {
      console.error("Failed to update brand:", error);
      throw error;
    }
  },
  deleteBrand: async (id, type = "soft") => {
    try {
      const response = await apiService.delete(`/brands/${id}?type=${type}`);
      return response.data;
    } catch (error) {
      console.error("Failed to delete brand:", error);
      throw error;
    }
  },
  restoreBrand: async (id) => {
    try {
      const response = await apiService.patch(`/brands/${id}/restore`);
      return response.data;
    } catch (error) {
      console.error("Failed to restore brand:", error);
      throw error;
    }
  },
  getBrandById: async (id) => {
    try {
      const response = await apiService.get(`/brands/${id}`);
      return response.data;
    } catch (error) {
      console.error("Failed to fetch brand by ID:", error);
      throw error;
    }
  },
};

export default brandService;
