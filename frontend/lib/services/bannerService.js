import apiService from "./apiService";

const bannerService = {
  // Get all active banners
  getBanners: async () => {
    const response = await apiService.get("/banners?activeOnly=true&position=home_hero");
    // The public endpoint already limits results to active, scheduled hero banners.
    if (response?.data?.data) {
        return response.data.data;
    }
    return [];
  },

  // Increment banner click count
  incrementClickCount: async (bannerId) => {
    const response = await apiService.patch(`/banners/${bannerId}/click`);
    return response.data;
  },

  // Increment banner view count
  incrementViewCount: async (bannerId) => {
    const response = await apiService.patch(`/banners/${bannerId}/view`);
    return response.data;
  }
};

export default bannerService;
