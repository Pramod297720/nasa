import apiService from "@/lib/apiService.js";

const brandService = {
  getBrands: async ({
    page = 1,
    size = 10,
    searchTerm = "",
    status = "",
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

      if (status) {
        params.append("status", status);
      }

      const response = await apiService.get(`/brands?${params.toString()}`);
      return response.data;
    } catch (error) {
      console.error("Failed to fetch brands:", error);
      throw error;
    }
  },

  getBrandById: async (id) => {
    try {
      const response = await apiService.get(`/brands/${id}`);
      return response.data;
    } catch (error) {
      console.error("Failed to fetch brand by ID:", error);
      throw error;
    }
  },
};

export default brandService;
