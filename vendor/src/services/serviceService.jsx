import apiService from "@/lib/apiService.js";
import { create } from "zustand";

const serviceService = {
  getServices: async ({
    page = 1,
    size = 10,
    searchTerm = "",
    sortField = "serviceCategoryId",
    sortOrder = "asc",
    serviceCategoryId = "",

    status = "active",
    vendorId = "",
  } = {}) => {
    try {
      const queryParams = new URLSearchParams({
        page,
        size,
        searchTerm,
        sortField,
        sortOrder,
        serviceCategoryId,
        vendorId,
        status,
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
};

export default serviceService;
