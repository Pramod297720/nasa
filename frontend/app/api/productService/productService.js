import axios from "axios";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Add request interceptor to include auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  },
);

// Add response interceptor to handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Handle unauthorized access
      localStorage.removeItem("token");
      window.location.href = "/login";
    }
    return Promise.reject(error);
  },
);

const productService = {
  // Get all products with filters (matching backend API)
  getProducts: async (params = {}) => {
    const {
      page = 1,
      size = 10,
      searchTerm = "",
      sortField = "subCategoryId",
      sortOrder = "asc",
      subCategoryId = "",
      brandId = "",
      categoryId = "",
      vendorId = "",
      status = "",
      condition = "all",
      isSecondHand = null,
      minPrice = null,
      maxPrice = null,
      minRating = null,
      isFeatured = null,
    } = params;

    const queryParams = new URLSearchParams();

    // Add required parameters
    queryParams.append("page", page.toString());
    queryParams.append("size", size.toString());
    queryParams.append("sortField", sortField);
    queryParams.append("sortOrder", sortOrder);

    // Add optional parameters only if they have values
    if (searchTerm) queryParams.append("searchTerm", searchTerm);
    if (subCategoryId) queryParams.append("subCategoryId", subCategoryId);
    if (brandId) queryParams.append("brandId", brandId);
    if (categoryId) queryParams.append("categoryId", categoryId);
    if (vendorId) queryParams.append("vendorId", vendorId);
    if (status) queryParams.append("status", status);
    if (condition && condition !== "all")
      queryParams.append("condition", condition);
    if (minPrice !== null) queryParams.append("minPrice", minPrice);
    if (maxPrice !== null) queryParams.append("maxPrice", maxPrice);
    if (minRating !== null) queryParams.append("minRating", minRating);
    if (isSecondHand !== null) queryParams.append("isSecondHand", isSecondHand);
    if (isFeatured !== null) queryParams.append("isFeatured", isFeatured);

    const response = await api.get(`/products?${queryParams.toString()}`);
    return response.data;
  },

  // Get product by ID
  getProductById: async (productId) => {
    const response = await api.get(`/products/${productId}`);
    return response.data;
  },

  // Get product by slug
  getProductBySlug: async (slug) => {
    const findMatch = (list) => {
      const exactMatch = list.find((p) => p.slug === slug);
      if (exactMatch) return exactMatch;
      return list.find((p) => p.slug?.toLowerCase() === slug?.toLowerCase());
    };

    let products = [];
    const response = await api.get(`/products?slug=${slug}`);
    products = response.data?.products || response.data?.data?.products || [];

    let match = findMatch(products);
    if (match) {
      return { success: true, data: match };
    }

    if (slug) {
      const fallbackResponse = await api.get(
        `/products?searchTerm=${encodeURIComponent(slug)}`,
      );
      products =
        fallbackResponse.data?.products ||
        fallbackResponse.data?.data?.products ||
        [];
      match = findMatch(products);
      if (match) {
        return { success: true, data: match };
      }
    }

    if (slug?.includes("-")) {
      const spacedSlug = slug.replace(/-/g, " ");
      const fallbackResponse = await api.get(
        `/products?searchTerm=${encodeURIComponent(spacedSlug)}`,
      );
      products =
        fallbackResponse.data?.products ||
        fallbackResponse.data?.data?.products ||
        [];
      match = findMatch(products);
      if (match) {
        return { success: true, data: match };
      }
    }

    return {
      success: false,
      message: "Product not found",
      data: null,
    };
  },

  // Get featured products
  getFeaturedProducts: async (limit = 6) => {
    try {
      const response = await api.get(
        `/products?isFeatured=true&size=${limit}&sortField=createdAt&sortOrder=desc`,
      );

      // If no featured products found, fallback to recent products
      if (!response.data?.products || response.data.products.length === 0) {
        const recentResponse = await api.get(
          `/products?size=${limit}&sortField=createdAt&sortOrder=desc&status=active`,
        );
        return recentResponse.data;
      }

      return response.data;
    } catch (error) {
      console.error("Error fetching featured products:", error);
      // Fallback to recent products on error
      try {
        const recentResponse = await api.get(
          `/products?size=${limit}&sortField=createdAt&sortOrder=desc&status=active`,
        );
        return recentResponse.data;
      } catch (fallbackError) {
        console.error("Error fetching fallback products:", fallbackError);
        throw fallbackError;
      }
    }
  },

  // Get related products (same category/subcategory) - using a fallback since backend doesn't have this endpoint
  getRelatedProducts: async (productId, limit = 10) => {
    try {
      // First try to get products from the same category
      const productResponse = await api.get(`/products/${productId}`);
      const product = productResponse.data?.data;

      if (product?.categoryId) {
        const relatedResponse = await api.get(
          `/products?categoryId=${product.categoryId}&size=${limit}&status=active`,
        );
        return {
          ...relatedResponse.data,
          products:
            relatedResponse.data?.products
              ?.filter((p) => p._id !== productId)
              ?.slice(0, limit) || [],
        };
      }

      // Fallback: return recent products
      const recentResponse = await api.get(
        `/products?size=${limit}&sortField=createdAt&sortOrder=desc&status=active`,
      );
      return {
        ...recentResponse.data,
        products:
          recentResponse.data?.products
            ?.filter((p) => p._id !== productId)
            ?.slice(0, limit) || [],
      };
    } catch (error) {
      console.error("Failed to get related products:", error);
      return { products: [] };
    }
  },

  // Search products
  searchProducts: async (query, filters = {}) => {
    const params = {
      searchTerm: query,
      page: filters.page || 1,
      size: filters.size || 12,
      sortField: filters.sortField || "relevance",
      sortOrder: filters.sortOrder || "desc",
      ...filters,
    };

    const response = await api.get("/products", { params });
    return response.data;
  },

  // Get products by category
  getProductsByCategory: async (categoryId, params = {}) => {
    const response = await api.get(`/products?categoryId=${categoryId}`, {
      params,
    });
    return response.data;
  },

  // Get products by subcategory
  getProductsBySubCategory: async (subCategoryId, params = {}) => {
    const response = await api.get(`/products?subCategoryId=${subCategoryId}`, {
      params,
    });
    return response.data;
  },
};

export default productService;
