import apiService from "@/lib/apiService.js";

const permissionService = {
  getPermissions: async () => {
    try {
      const response = await apiService.get(`/permissions`);
      return response.data;
    } catch (error) {
      console.error("Failed to fetch permissions:", error);
      throw error;
    }
  },
};

export default permissionService;
