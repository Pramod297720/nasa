import apiService from "@/lib/apiService.js";

const uomService = {
  getUoms: async ({
    page = 1,
    size = 10,
    searchTerm = "",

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

      if (searchTerm) {
        params.append("searchTerm", searchTerm);
      }

      const response = await apiService.get(`/uoms?${params.toString()}`);
      return response.data;
    } catch (error) {
      console.error("Failed to fetch uoms:", error);
      throw error;
    }
  },

  getUomById: async (id) => {
    try {
      const response = await apiService.get(`/uoms/${id}`);
      return response.data;
    } catch (error) {
      console.error("Failed to fetch uom by ID:", error);
      throw error;
    }
  },
};

export default uomService;
