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
  getUsers: async (paramsObj) => {
    try {
      // Only include defined params
      const params = {};
      if (paramsObj.page !== undefined) params.page = paramsObj.page;
      if (paramsObj.size !== undefined) params.size = paramsObj.size;
      if (paramsObj.searchTerm !== undefined)
        params.searchTerm = paramsObj.searchTerm;
      if (paramsObj.vendor !== undefined) params.vendor = paramsObj.vendor;
      if (paramsObj.sortField !== undefined)
        params.sortField = paramsObj.sortField;
      if (paramsObj.sortOrder !== undefined)
        params.sortOrder = paramsObj.sortOrder;
      if (paramsObj.status !== undefined) params.status = paramsObj.status;
      if (paramsObj.role !== undefined) params.role = paramsObj.role;
      if (paramsObj.deleted !== undefined) params.deleted = paramsObj.deleted;

      const response = await apiService.get("/users", { params });
      return response.data;
    } catch (error) {
      console.error("Failed to fetch users:", error);
      throw error;
    }
  },
  createUser: async (userData) => {
    try {
      const response = await apiService.post("/users/admin", userData);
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
  deleteUser: async (id) => {
    try {
      const response = await apiService.delete(`/users/${id}`);
      return response.data;
    } catch (error) {
      console.error("Failed to delete user:", error);
      throw error;
    }
  },
  restoreUser: async (id) => {
    try {
      const response = await apiService.patch(`/users/${id}/restore`);
      return response.data;
    } catch (error) {
      console.error("Failed to restore user:", error);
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
