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
    search = "",
    status = "",
    category = "",
    sortOrder = "desc",
  }) => {
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        size: size.toString(),
        sortOrder,
      });

      if (status) {
        params.append("status", status);
      }

      if (search) {
        params.append("search", search);
      }

      if (category) {
        params.append("category", category);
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

  updateContactAdminStatus: async (id, payload) => {
    try {
      const response = await apiService.put(`/contact-admin/${id}/status`, {
        ...(typeof payload === "string" ? { status: payload } : payload),
      });
      return response.data;
    } catch (error) {
      console.error("Failed to update contact admin status:", error);
      throw error;
    }
  },
  replyToTicket: async (id, message, { internal = false } = {}) => {
    const response = await apiService.post(`/contact-admin/${id}/replies`, { message, internal });
    return response.data;
  },
  deleteContactAdmin: async (id) => {
    try {
      const response = await apiService.delete(`/contact-admin/${id}`);
      return response.data;
    } catch (error) {
      console.error("Failed to delete contact admin request:", error);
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
  getAssignees: async () => {
    const response = await apiService.get("/contact-admin/assignees");
    return response.data;
  },
};

export default contactAdminService;
