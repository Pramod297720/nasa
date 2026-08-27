import apiService from "./apiService";

const serviceService = {
  // Get all services (matching backend API)
  getServices: async (params = {}) => {
    const {
      page = 1,
      size = 10,
      searchTerm = "",
      status = "active",
      sortField = "createdAt",
      sortOrder = "desc",
      serviceCategoryId,
      serviceSubCategoryId,
      vendorId,
      minPrice,
      maxPrice,
      minRating,
      pricingUnit,
      isFeatured,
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

    if (serviceSubCategoryId) {
      queryParams.append("serviceSubCategoryId", serviceSubCategoryId);
    }

    if (vendorId) {
      queryParams.append("vendorId", vendorId);
    }

    if (minPrice) {
      queryParams.append("minPrice", minPrice);
    }

    if (maxPrice) {
      queryParams.append("maxPrice", maxPrice);
    }

    if (minRating) {
      queryParams.append("minRating", minRating);
    }

    if (pricingUnit) {
      queryParams.append("pricingUnit", pricingUnit);
    }

    if (isFeatured) {
      queryParams.append("isFeatured", isFeatured);
    }

    const response = await apiService.get(
      `serviceCategories?page=1&size=12`,
    );
    return response.data;
  },

  // Get service by ID (matching backend API)
  getServiceById: async (serviceId) => {
    const response = await apiService.get(`services/${serviceId}`);
    return response.data;
  },
};

export default serviceService;
