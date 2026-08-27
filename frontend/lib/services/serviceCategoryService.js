import apiService from "./apiService";

const serviceCategoryService = {
  // Get all service categories
  getServiceCategories: async (params = {}) => {
    const {
      page = 1,
      size = 100,
      searchTerm = "",
      status = "active",
      sortField = "name",
      sortOrder = "asc",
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

    const response = await apiService.get(
      `serviceCategories?${queryParams.toString()}`,
    );
    return response.data;
  },

  // Get service category by ID
  getServiceCategoryById: async (categoryId) => {
    const response = await apiService.get(`serviceCategories/${categoryId}`);
    return response.data;
  },
};

export default serviceCategoryService;
