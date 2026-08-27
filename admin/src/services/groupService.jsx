import apiService from "@/lib/apiService.js";

const groupService = {
  // ✅ Fetch all groups with optional query params
  getGroups: async (params = {}) => {
    try {
      const response = await apiService.get("/groups", { params });
      return response.data;
    } catch (error) {
      console.error("Failed to fetch groups:", error);
      throw error;
    }
  },

  // ✅ Fetch single group by ID
  getGroup: async (id) => {
    try {
      const response = await apiService.get(`/groups/${id}`);
      return response.data;
    } catch (error) {
      console.error(`Failed to fetch group ${id}:`, error);
      throw error;
    }
  },

  // ✅ Create new group
  createGroup: async (groupData) => {
    try {
      const response = await apiService.post("/groups", groupData);
      return response.data;
    } catch (error) {
      console.error("Failed to create group:", error);
      throw error;
    }
  },

  // ✅ Update group by ID
  updateGroup: async (id, groupData) => {
    try {
      const response = await apiService.patch(`/groups/${id}`, groupData);
      return response.data;
    } catch (error) {
      console.error(`Failed to update group ${id}:`, error);
      throw error;
    }
  },

  // ✅ Delete group by ID (optionally soft/hard)
  deleteGroup: async (id, type = "soft") => {
    try {
      const response = await apiService.delete(`/groups/${id}`, {
        params: { type },
      });
      return response.data;
    } catch (error) {
      console.error(`Failed to delete group ${id}:`, error);
      throw error;
    }
  },
};

export default groupService;
