import apiService from "@/lib/apiService.js";

const vendorService = {
  getVendorById: async (vendorId) => {
    try {
      const response = await apiService.get(`/vendors/${vendorId}`);
      return response.data;
    } catch (error) {
      console.error("Failed to fetch:", error);
      throw error;
    }
  },
  getVendors: async (
    pageIndex = 0,
    pageSize = 10,
    searchTerm = "",
    status = "active"
  ) => {
    try {
      const response = await apiService.get("/vendors", {
        params: {
          pageIndex,
          pageSize,
          searchTerm,
          status,
        },
      });
      return response.data;
    } catch (error) {
      console.error("Failed to fetch vendors:", error);
      throw error;
    }
  },
  createVendor: async (vendorData) => {
    try {
      const response = await apiService.post("/vendors", vendorData);
      return response.data;
    } catch (error) {
      console.error("Failed to create vendor:", error);
      throw error;
    }
  },
  updateVendor: async (vendorId, vendorData) => {
    try {
      const response = await apiService.put(`/vendors/${vendorId}`, vendorData);
      return response.data;
    } catch (error) {
      console.error("Failed to update vendor:", error);
      throw error;
    }
  },
};

export default vendorService;
