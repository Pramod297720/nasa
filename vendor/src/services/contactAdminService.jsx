import apiService from "@/lib/apiService.js";

const contactAdminService = {
  createContactAdmin: async (data) => {
    try {
      const response = await apiService.post("/contact-admin", data);
      return response.data;
    } catch (error) {
      console.error("Failed to create contact admin request:", error);
      throw error;
    }
  },

  getContactAdminRequests: async ({
    page = 1,
    size = 10,
    status = "",
    type = "",
    sortField = "createdAt",
    sortOrder = "desc",
  }) => {
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        size: size.toString(),
        sortField,
        sortOrder,
      });

      if (status) {
        params.append("status", status);
      }

      if (type) {
        params.append("type", type);
      }

      const response = await apiService.get(
        `/contact-admin?${params.toString()}`
      );
      return response.data;
    } catch (error) {
      console.error("Failed to fetch contact admin requests:", error);
      throw error;
    }
  },

  updateContactAdminStatus: async (id, status) => {
    try {
      const response = await apiService.put(`/contact-admin/${id}`, { status });
      return response.data;
    } catch (error) {
      console.error("Failed to update contact admin status:", error);
      throw error;
    }
  },

  getContactAdminById: async (id) => {
    try {
      const response = await apiService.get(`/contact-admin/${id}`);
      return response.data;
    } catch (error) {
      console.error("Failed to fetch contact admin request:", error);
      throw error;
    }
  },
};

export default contactAdminService;
