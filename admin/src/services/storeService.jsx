import apiService from "@/lib/apiService.js";

const storeService = {
  getStores: async (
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

      const response = await apiService.get(`/stores?${params.toString()}`);
      return response.data;
    } catch (error) {
      console.error("Failed to fetch stores:", error);
      throw error;
    }
  },
  createStore: async (data) => {
    try {
      const response = await apiService.post(`/stores`, data);
      return response.data;
    } catch (error) {
      console.error("Failed to create store:", error);
      throw error;
    }
  },
  updateStore: async (id, data) => {
    try {
      const response = await apiService.put(`/stores/${id}`, data);
      return response.data;
    } catch (error) {
      console.error("Failed to update store:", error);
      throw error;
    }
  },
  deleteStore: async (id, type = "soft") => {
    try {
      const response = await apiService.delete(`/stores/${id}?type=${type}`);
      return response.data;
    } catch (error) {
      console.error("Failed to delete store:", error);
      throw error;
    }
  },
  getStoreById: async (id) => {
    try {
      const response = await apiService.get(`/stores/${id}`);
      return response.data;
    } catch (error) {
      console.error("Failed to fetch store by ID:", error);
      throw error;
    }
  },
};

export default storeService;
