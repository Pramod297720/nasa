import apiService from "./apiService";

const subCategoryService = {
  // Get all subcategories (matching backend API)
  getSubCategories: async () => {
    const response = await apiService.get("/subcategories");
    return response.data;
  },

  // Get subcategories by multiple category IDs (matching backend API)
  getSubcategoriesByIds: async (ids = [], page = 1, size = 10) => {
    const params = new URLSearchParams({
      page: page.toString(),
      size: size.toString(),
    });

    const hasCategoryIds = ids.length > 0;
    if (hasCategoryIds) params.append("ids", ids.join(","));

    // The category-filtered endpoint intentionally returns no results when
    // ids is empty. Use the general endpoint when callers need every active
    // subcategory (for example, the products page breadcrumb and filters).
    const endpoint = hasCategoryIds
      ? "/categories/subcategories"
      : "/subcategories";
    const response = await apiService.get(`${endpoint}?${params.toString()}`);
    return response.data;
  },

  // Get subcategories by category ID (matching backend API)
  getSubCategoriesByCategory: async (categoryId) => {
    const response = await apiService.get(
      `/categories/${categoryId}/subcategories`,
    );
    return response.data;
  },

  // Get subcategory by ID (matching backend API)
  getSubCategoryById: async (subCategoryId) => {
    const response = await apiService.get(`/subcategories/${subCategoryId}`);
    return response.data;
  },
};

export default subCategoryService;
