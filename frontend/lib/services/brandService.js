import apiService from "./apiService";

const brandService = {
  // Get all brands with pagination and filtering
  getBrands: async (params = {}) => {
    const {
      page = 1,
      size = 10,
      search = "",
      status = "active",
      sortField = "name",
      sortOrder = "asc",
    } = params;

    const queryParams = new URLSearchParams();

    if (page) queryParams.append("page", page.toString());
    if (size) queryParams.append("size", size.toString());
    if (search) queryParams.append("search", search);
    if (status) queryParams.append("status", status);
    if (sortField) queryParams.append("sortField", sortField);
    if (sortOrder) queryParams.append("sortOrder", sortOrder);

    const response = await apiService.get(`/brands?${queryParams.toString()}`);
    return response.data;
  },

  // Get brand by ID
  getBrandById: async (id) => {
    const response = await apiService.get(`/brands/${id}`);
    return response.data;
  },

  // Create new brand
  createBrand: async (brandData) => {
    const response = await apiService.post("/brands", brandData);
    return response.data;
  },

  // Update brand
  updateBrand: async (id, brandData) => {
    const response = await apiService.put(`/brands/${id}`, brandData);
    return response.data;
  },

  // Delete brand
  deleteBrand: async (id) => {
    const response = await apiService.delete(`/brands/${id}`);
    return response.data;
  },

  // Get brand statistics
  getBrandStats: async () => {
    const response = await apiService.get("/brands/stats");
    return response.data;
  },
};

export default brandService;
