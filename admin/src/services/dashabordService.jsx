import apiService from "@/lib/apiService.js";

const dashboardService = {
  // Get paginated & filtered stock adjustments
  getDashboardData: async ({} = {}) => {
    try {
      const response = await apiService.get(`/dashboard`);
      return response.data;
    } catch (error) {
      console.error("Failed to fetch dashboard data:", error);
      throw error;
    }
  },
};

export default dashboardService;
