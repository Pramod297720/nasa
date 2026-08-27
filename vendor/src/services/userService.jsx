import apiService from "@/lib/apiService.js";

const userService = {
  getUserById: async (userId) => {
    try {
      const response = await apiService.get(`/users/${userId}`);
      return response.data;
    } catch (error) {
      console.error("Failed to fetch:", error);
      throw error;
    }
  },
  getUsers: async (
    pageIndex = 0,
    pageSize = 10,
    searchTerm = "",
    status = "active",
    vendorId = null
  ) => {
    try {
      const response = await apiService.get("/users", {
        params: {
          pageIndex,
          pageSize,
          searchTerm,
          status,
          vendor: vendorId,
        },
      });
      return response.data;
    } catch (error) {
      console.error("Failed to fetch users:", error);
      throw error;
    }
  },
  createVendorUser: async (userData) => {
    try {
      const response = await apiService.post("/users/vendor", userData);
      return response.data;
    } catch (error) {
      console.error("Failed to create user:", error);
      throw error;
    }
  },
  updateUser: async (userId, userData) => {
    try {
      const response = await apiService.put(`/users/${userId}`, userData);
      return response.data;
    } catch (error) {
      console.error("Failed to update user:", error);
      throw error;
    }
  },

  changeUserStatus: async ({ id, status }) => {
    try {
      const response = await apiService.patch(`/users/${id}/change-status`, {
        status,
      });
      return response.data;
    } catch (error) {
      console.error("Failed to change user status:", error);
      throw error;
    }
  },
};

export default userService;
