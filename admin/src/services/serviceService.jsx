import apiService from "@/lib/apiService.js";

const serviceService = {
  getServices: async ({
    page = 1,
    size = 10,
    searchTerm = "",
    sortField = "updatedAt",
    sortOrder = "desc",
    serviceCategoryId = "",
    status = "active",
    vendorId = "",
    deleted = "false",
  } = {}) => {
    try {
      if (deleted === "true") {
        status = "inactive";
      }
      const queryParams = new URLSearchParams({
        page,
        size,
        searchTerm,
        sortField,
        sortOrder,
        serviceCategoryId,
        vendorId,
        status,
        deleted,
      }).toString();

      const response = await apiService.get(`/services?${queryParams}`);
      return response.data;
    } catch (error) {
      console.error("Failed to fetch services:", error);
      throw error;
    }
  },

  getServiceById: async (serviceId) => {
    try {
      const response = await apiService.get(`/services/${serviceId}`);
      return response.data;
    } catch (error) {
      console.error("Failed to fetch service by ID:", error);
      throw error;
    }
  },

  createService: async (serviceData) => {
    try {
      const response = await apiService.post("/services", serviceData);
      return response.data;
    } catch (error) {
      console.error("Failed to create service:", error);
      throw error;
    }
  },

  updateService: async (serviceId, serviceData) => {
    try {
      const response = await apiService.put(
        `/services/${serviceId}`,
        serviceData
      );
      return response.data;
    } catch (error) {
      console.error("Failed to update service:", error);
      throw error;
    }
  },
  deleteService: async (serviceId) => {
    try {
      const response = await apiService.delete(`/services/${serviceId}`);
      return response.data;
    } catch (error) {
      console.error("Failed to delete service:", error);
      throw error;
    }
  },

  restoreService: async (serviceId) => {
    try {
      const response = await apiService.patch(`/services/restore/${serviceId}`);
      return response.data;
    } catch (error) {
      console.error("Failed to restore service:", error);
      throw error;
    }
  },
};

export default serviceService;
