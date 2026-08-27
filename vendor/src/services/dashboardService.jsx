import apiService from "@/lib/apiService.js";

const dashboardService = {
  getDashboardData: async () => {
    try {
      const response = await apiService.get(`/dashboard`);
      return response.data;
    } catch (error) {
      console.error("Failed to fetch dashboard stats:", error);
      throw error;
    }
  },
};

export default dashboardService;
