import apiService from "@/lib/apiService.js";

const bannerService = {
  // Get All Banners
  getBanners: async ({
    page = 1,
    size = 10,
    searchTerm = "",
    status = "",
    sortField = "createdAt",
    sortOrder = "desc",
    deleted = "false",
  } = {}) => {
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

      if (status && status !== "deleted") {
        params.append("status", status);
      }

      const response = await apiService.get(`/banners?${params.toString()}`);

      return response.data;
    } catch (error) {
      console.error("Failed to fetch banners:", error);
      throw error;
    }
  },

  // Get Banner By ID
  getBannerById: async (id) => {
    try {
      const response = await apiService.get(`/banners/${id}`);
      return response.data;
    } catch (error) {
      console.error("Failed to fetch banner:", error);
      throw error;
    }
  },

  // Create Banner
  createBanner: async (data) => {
    try {
      const response = await apiService.post("/banners", data);
      return response.data;
    } catch (error) {
      console.error("Failed to create banner:", error);
      throw error;
    }
  },

  // Update Banner
  updateBanner: async (id, data) => {
    try {
      const response = await apiService.patch(`/banners/${id}`, data);
      return response.data;
    } catch (error) {
      console.error("Failed to update banner:", error);
      throw error;
    }
  },

  // Delete Banner
  deleteBanner: async (id) => {
    try {
      const response = await apiService.delete(`/banners/${id}`);
      return response.data;
    } catch (error) {
      console.error("Failed to delete banner:", error);
      throw error;
    }
  },

  // Increment Click Count
  incrementClickCount: async (id) => {
    try {
      const response = await apiService.patch(`/banners/${id}/click`);
      return response.data;
    } catch (error) {
      console.error("Failed to increment click count:", error);
      throw error;
    }
  },

  // Increment View Count
  incrementViewCount: async (id) => {
    try {
      const response = await apiService.patch(`/banners/${id}/view`);
      return response.data;
    } catch (error) {
      console.error("Failed to increment view count:", error);
      throw error;
    }
  },
};

export default bannerService;
