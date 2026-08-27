import apiService from "@/lib/apiService.js";

const vendorSettlementService = {
  getVendorSettlements: async ({
    page = 1,
    limit = 20,
    payoutStatus = "",
    vendorId = "",
    sort = "desc",
  } = {}) => {
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
        sort,
      });

      if (payoutStatus) {
        params.append("payoutStatus", payoutStatus);
      }

      if (vendorId) {
        params.append("vendorId", vendorId);
      }

      const response = await apiService.get(
        `/vendor-settlements?${params.toString()}`,
      );

      return response.data;
    } catch (error) {
      console.error("Failed to fetch vendor settlements:", error);
      throw error;
    }
  },
  getVendorSettlementById: async (id) => {
    try {
      const { data } = await apiService.get(`/vendor-settlements/${id}`);

      return data;
    } catch (error) {
      console.error("Failed to fetch settlement by id:", error);
      throw error;
    }
  },
};

export default vendorSettlementService;
