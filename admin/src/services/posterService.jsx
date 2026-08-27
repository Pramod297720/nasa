import apiService from "@/lib/apiService.js";

const posterService = {
  getPosters: async (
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

      const response = await apiService.get(`/posters?${params.toString()}`);
      return response.data;
    } catch (error) {
      console.error("Failed to fetch posters:", error);
      throw error;
    }
  },
  createPoster: async (data) => {
    try {
      const response = await apiService.post(`/posters`, data);
      return response.data;
    } catch (error) {
      console.error("Failed to create poster:", error);
      throw error;
    }
  },
  updatePoster: async (id, data) => {
    try {
      const response = await apiService.put(`/posters/${id}`, data);
      return response.data;
    } catch (error) {
      console.error("Failed to update poster:", error);
      throw error;
    }
  },
  deletePoster: async (id, type = "soft") => {
    try {
      const response = await apiService.delete(`/posters/${id}?type=${type}`);
      return response.data;
    } catch (error) {
      console.error("Failed to delete poster:", error);
      throw error;
    }
  },
  getPosterById: async (id) => {
    try {
      const response = await apiService.get(`/posters/${id}`);
      return response.data;
    } catch (error) {
      console.error("Failed to fetch poster by ID:", error);
      throw error;
    }
  },
};

export default posterService;
