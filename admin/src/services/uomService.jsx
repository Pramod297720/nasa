import apiService from "@/lib/apiService.js";

const uomService = {
  getUoms: async ({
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

      const response = await apiService.get(`/uoms?${params.toString()}`);
      return response.data;
    } catch (error) {
      console.error("Failed to fetch uoms:", error);
      throw error;
    }
  },
  createUom: async (data) => {
    try {
      const response = await apiService.post(`/uoms`, data);
      return response.data;
    } catch (error) {
      console.error("Failed to create uom:", error);
      throw error;
    }
  },
  updateUom: async (id, data) => {
    try {
      const response = await apiService.put(`/uoms/${id}`, data);
      return response.data;
    } catch (error) {
      console.error("Failed to update uom:", error);
      throw error;
    }
  },
  deleteUom: async (id, type = "soft") => {
    try {
      const response = await apiService.delete(`/uoms/${id}?type=${type}`);
      return response.data;
    } catch (error) {
      console.error("Failed to delete uom:", error);
      throw error;
    }
  },

  restoreUom: async (id) => {
    try {
      const response = await apiService.patch(`/uoms/${id}/restore`);
      return response.data;
    } catch (error) {
      console.error("Failed to restore uom:", error);
      throw error;
    }
  },
  getUomById: async (id) => {
    try {
      const response = await apiService.get(`/uoms/${id}`);
      return response.data;
    } catch (error) {
      console.error("Failed to fetch uom by ID:", error);
      throw error;
    }
  },
};

export default uomService;
