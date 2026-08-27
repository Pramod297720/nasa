import apiService from "./apiService";

const serviceSubCategoryService = {
  // Get all service subcategories
  getServiceSubCategories: async (params = {}) => {
    const {
      page = 1,
      size = 100,
      searchTerm = "",
      status = "active",
      sortField = "name",
      sortOrder = "asc",
      serviceCategoryId,
    } = params;

    const queryParams = new URLSearchParams({
      page: page.toString(),
      size: size.toString(),
      sortField,
      sortOrder,
    });

    if (searchTerm) {
      queryParams.append("searchTerm", searchTerm);
    }

    if (status) {
      queryParams.append("status", status);
    }

    if (serviceCategoryId) {
      queryParams.append("serviceCategoryId", serviceCategoryId);
    }

    const response = await apiService.get(
      `/api/serviceSubCategories?${queryParams.toString()}`,
    );
    return response.data;
  },

  // Get service subcategory by ID
  getServiceSubCategoryById: async (subCategoryId) => {
    const response = await apiService.get(`/api/serviceSubCategories/${subCategoryId}`);
    return response.data;
  },
};

export default serviceSubCategoryService;
