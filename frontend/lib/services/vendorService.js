import apiService from "./apiService";

// Helper function to validate vendor ID
const validateVendorId = (vendorId) => {
  if (!vendorId) {
    const error = new Error("Vendor ID is required");
    error.name = "ValidationError";
    throw error;
  }
  return true;
};

// Vendor endpoints
export const followVendor = async (vendorId) => {
  try {
    validateVendorId(vendorId);
    console.log("[VendorService] Following vendor:", vendorId);

    const response = await apiService.post(`/vendors/${vendorId}/follow`, {});
    console.log("[VendorService] Follow success:", response.data);
    return response.data;
  } catch (error) {
    console.error("[VendorService] Follow error:", error);
    if (error.response?.status === 401) {
      throw new Error("Please login to follow vendors");
    }
    throw error;
  }
};

export const unfollowVendor = async (vendorId) => {
  try {
    validateVendorId(vendorId);
    console.log("[VendorService] Unfollow vendor:", vendorId);

    const response = await apiService.delete(`/vendors/${vendorId}/follow`);
    console.log("[VendorService] Unfollow success:", response.data);
    return response.data;
  } catch (error) {
    console.error("[VendorService] Unfollow error:", error);
    if (error.response?.status === 401) {
      throw new Error("Please login to unfollow vendors");
    }
    throw error;
  }
};

export const checkIsFollowing = async (vendorId) => {
  try {
    validateVendorId(vendorId);
    console.log("[VendorService] Checking follow status for vendor:", vendorId);

    const response = await apiService.get(`/vendors/${vendorId}/follow/check`);
    console.log("[VendorService] Follow status:", response.data);
    return response.data;
  } catch (error) {
    // If 404 or 401, the user is not following the vendor
    if (error.response?.status === 404 || error.response?.status === 401) {
      console.log("[VendorService] User is not following vendor");
      return { isFollowing: false };
    }

    console.error("[VendorService] Error checking follow status:", error);
    return { isFollowing: false };
  }
};

export const getVendorDetails = async (vendorId) => {
  try {
    validateVendorId(vendorId);
    console.log("[VendorService] Fetching vendor details for:", vendorId);

    const response = await apiService.get(`/vendors/${vendorId}`);
    console.log("[VendorService] Vendor details full response:", response);
    console.log("[VendorService] Vendor details response.data:", response.data);

    // The backend returns { success, message, data } structure
    // response.data.data contains the actual vendor object
    if (response?.data?.data) {
      console.log("[VendorService] Returning vendor data:", response.data.data);
      return response.data.data;
    }

    // Fallback: if data is directly in response.data
    if (response?.data) {
      console.log("[VendorService] Returning response.data:", response.data);
      return response.data;
    }

    console.error("[VendorService] Unexpected response structure:", response);
    throw new Error("Unexpected response structure from server");
  } catch (error) {
    console.error("[VendorService] Error fetching vendor details:", error);
    if (error.response?.status === 404) {
      console.log("[VendorService] Vendor not found");
    }
    throw error;
  }
};

export const getVendorProducts = async (vendorId) => {
  try {
    validateVendorId(vendorId);
    console.log("[VendorService] Fetching products for vendor:", vendorId);

    const response = await apiService.get(`/products`, {
      params: {
        vendorId,
        status: "active",
        deleted: "false",
        page: 1,
        size: 100,
      },
    });

    console.log("[VendorService] Vendor products full response:", response);
    console.log(
      "[VendorService] Vendor products response.data:",
      response.data,
    );

    // Return the products array from the response data
    // Backend returns { success, message, data: { products: [...] } }
    if (response?.data?.data?.products) {
      console.log(
        "[VendorService] Returning products:",
        response.data.data.products,
      );
      return response.data.data.products;
    }

    // Fallback patterns
    if (response?.data?.products) {
      console.log(
        "[VendorService] Returning products from data.products:",
        response.data.products,
      );
      return response.data.products;
    }

    if (Array.isArray(response?.data)) {
      console.log("[VendorService] Returning array from data:", response.data);
      return response.data;
    }

    console.log("[VendorService] No products found, returning empty array");
    return [];
  } catch (error) {
    console.error("[VendorService] Error fetching vendor products:", error);
    return [];
  }
};

const vendorService = {
  followVendor,
  unfollowVendor,
  checkIsFollowing,
  getVendorDetails,
  getVendorProducts,
};

export default vendorService;
