import apiService from "@/lib/apiService.js";

const userActivityLogService = {
  getUserActivityLogs: async ({
    page = 1,
    limit = 20,
    user = "",
    tags = "",
    success = undefined,
    method = "",
    endpoint = "",
    sortBy = "createdAt",
    order = "desc",
  } = {}) => {
    try {
      const queryParams = new URLSearchParams({
        page,
        limit,
        ...(user && { user }),
        ...(tags && { tags }),
        ...(success !== undefined && { success }),
        ...(method && { method }),
        ...(endpoint && { endpoint }),
        sortBy,
        order,
      }).toString();

      const response = await apiService.get(`/useractivitylogs?${queryParams}`);
      return response.data;
    } catch (error) {
      console.error("Failed to fetch user activity logs:", error);
      throw error;
    }
  },
};

export default userActivityLogService;
