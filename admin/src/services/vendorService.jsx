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

  getVendors: async ({
    page = 1,
    size = 10,
    searchTerm = "",
    status = "active",
    sortField = "createdAt",
    sortOrder = "desc",
    deleted = "false",
    pendingApproval = "false",
  }) => {
    try {
      if (pendingApproval === "true") {
        deleted = "false";
        status = "all";
      }
      const response = await apiService.get("/vendors", {
        params: {
          page,
          size,
          searchTerm,
          status,
          sortField,
          sortOrder,
          deleted,
          pendingApproval,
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
  deleteVendor: async (vendorId) => {
    try {
      const response = await apiService.delete(`/vendors/${vendorId}`);
      return response.data;
    } catch (error) {
      console.error("Failed to delete vendor:", error);
      throw error;
    }
  },
  restoreVendor: async (vendorId) => {
    try {
      const response = await apiService.patch(`/vendors/${vendorId}/restore`);
      return response.data;
    } catch (error) {
      console.error("Failed to restore vendor:", error);
      throw error;
    }
  },
  changeVendorStatus: async ({ id, status }) => {
    try {
      const response = await apiService.patch(`/vendors/${id}/change-status`, {
        status,
      });
      return response.data;
    } catch (error) {
      console.error("Failed to change vendor status:", error);
      throw error;
    }
  },
  changeVendorEmail: async ({ id, newEmail }) => {
    try {
      const response = await apiService.patch(`/vendors/${id}/change-email`, {
        newEmail,
      });
      return response.data;
    } catch (error) {
      console.error("Failed to change vendor email:", error);
      throw error;
    }
  },
  resendVendorVerificationEmail: async (vendorEmail) => {
    try {
      const response = await apiService.post(
        "auth/resend-vendor-verification-email",
        { vendorEmail }
      );
      return response.data;
    } catch (error) {
      throw error;
    }
  },
};

export default vendorService;
