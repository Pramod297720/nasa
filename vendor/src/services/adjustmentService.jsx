import apiService from "@/lib/apiService.js";

const adjustmentService = {
  // Get paginated & filtered stock adjustments
  getAdjustments: async ({
    page = 1,
    limit = 10,
    adjustmentType = "",
    search = "",
    vendorId = "",
  } = {}) => {
    try {
      const queryParams = new URLSearchParams({
        page,
        limit,
        adjustmentType,
        search,
        vendorId,
      }).toString();

      const response = await apiService.get(
        `/stock-adjustments?${queryParams}`
      );
      return response.data;
    } catch (error) {
      console.error("Failed to fetch stock adjustments:", error);
      throw error;
    }
  },

  // Get a single stock adjustment by ID
  getAdjustmentById: async (adjustmentId) => {
    try {
      const response = await apiService.get(
        `/stock-adjustments/${adjustmentId}`
      );
      return response.data;
    } catch (error) {
      console.error("Failed to fetch stock adjustment by ID:", error);
      throw error;
    }
  },

  // Create a stock adjustment
  createAdjustment: async (adjustmentData) => {
    try {
      const response = await apiService.post(
        "/stock-adjustments",
        adjustmentData
      );
      return response.data;
    } catch (error) {
      console.error("Failed to create stock adjustment:", error);
      throw error;
    }
  },
};

export default adjustmentService;
