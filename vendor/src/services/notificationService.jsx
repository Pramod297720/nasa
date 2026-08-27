import apiService from "@/lib/apiService.js";

const notificationService = {
  getNotification: async ({
    page = 1,
    size = 10,
    status = "",
    // or unread
  } = {}) => {
    try {
      const queryParams = new URLSearchParams({
        page,
        size,
        status,
      }).toString();

      const response = await apiService.get(`/notifications?${queryParams}`);
      return response.data;
    } catch (error) {
      console.error("Failed to fetch services:", error);
      throw error;
    }
  },
  markAsRead: async (id) => {
    try {
      const response = await apiService.patch(`/notifications/${id}/markread`);
      return response.data;
    } catch (error) {
      console.error("Failed to mark notification as read:", error);
      throw error;
    }
  },
  markAllAsRead: async () => {
    try {
      const response = await apiService.post(`/notifications/markallasread`);
      return response.data;
    } catch (error) {
      console.error("Failed to mark all notifications as read:", error);
      throw error;
    }
  },
};

export default notificationService;
