import apiService from "./apiService";

const contactAdminService = {
  createContactAdmin: async (data) => (await apiService.post("/contact-admin", data)).data,
  getContactAdminRequests: async ({ page = 1, size = 10, search = "", status = "", category = "", sortOrder = "desc" } = {}) => {
    const params = new URLSearchParams({ page: String(page), size: String(size), sortOrder });
    if (search) params.set("search", search);
    if (status) params.set("status", status);
    if (category) params.set("category", category);
    return (await apiService.get(`/contact-admin?${params}`)).data;
  },
  getContactAdminById: async (id) => (await apiService.get(`/contact-admin/${id}`)).data,
  replyToTicket: async (id, data) => (await apiService.post(`/contact-admin/${id}/replies`, data)).data,
  updateContactAdminStatus: async (id, data) => (await apiService.put(`/contact-admin/${id}/status`, data)).data,
  uploadAttachment: async (file) => {
    const data = new FormData();
    data.append("files", file);
    const response = await apiService.post("/upload", data, { headers: { "Content-Type": "multipart/form-data" } });
    const uploaded = response.data?.data;
    const url = uploaded?.url || uploaded?.fileUrl;
    if (!url) throw new Error("Image upload did not return a file URL");
    return { url, name: file.name, mimeType: file.type };
  },
};

export default contactAdminService;
