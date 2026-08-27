import axios from "axios";
import authService from "./authService";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;
const apiService = axios.create({ baseURL: API_BASE_URL });

// Token refresh queue
let isRefreshing = false;
let refreshSubscribers = [];

const onTokenRefreshed = (token) => {
  refreshSubscribers.forEach((callback) => callback(token));
  refreshSubscribers = [];
};

const addRefreshSubscriber = (callback) => {
  refreshSubscribers.push(callback);
};

// Refresh Access Token Logic
const refreshAccessToken = async () => {
  const refreshTokenObj =
    typeof window !== "undefined" ? authService.getRefreshToken() : null;

  if (!refreshTokenObj?.token) {
    throw new Error("No refresh token available");
  }

  try {
    const response = await axios.post(
      `${API_BASE_URL}/auth/refresh-token`,
      {
        refreshToken: refreshTokenObj.token,
      },
      {
        withCredentials: true,
      },
    );

    const newAccessToken = response.data.accessToken;
    const newRefreshToken = response.data.refreshToken;

    // Store new tokens
    if (typeof window !== "undefined") {
      authService.setTokens(newAccessToken, newRefreshToken);
    }

    onTokenRefreshed(newAccessToken.token);
    return newAccessToken.token;
  } catch (err) {
    console.error("Error refreshing access token:", err);
    // Clear auth state on refresh failure
    if (typeof window !== "undefined") {
      authService.clearTokens();
    }
    throw new Error("Failed to refresh access token");
  }
};

// Request Interceptor - attach access token
apiService.interceptors.request.use(
  (config) => {
    const tokenObj =
      typeof window !== "undefined" ? authService.getAccessToken() : null;

    if (tokenObj?.token) {
      config.headers.Authorization = `Bearer ${tokenObj.token}`;
    }

    config.headers["X-Portal"] =
      process.env.NEXT_PUBLIC_PORTAL || "USER_PORTAL";

    // Debug logging for login requests
    if (config.url?.includes("/auth/login")) {
      console.log("Login request config:", {
        url: config.url,
        method: config.method,
        headers: config.headers,
        data: config.data,
      });
    }

    return config;
  },
  (error) => Promise.reject(error),
);

// Response Interceptor - handle 401 and try refresh
apiService.interceptors.response.use(
  (response) => response,
  async (error) => {
    // Log all errors for debugging
    if (error.config?.url?.includes("/auth/login")) {
      console.error("Login request failed:", {
        message: error.message,
        code: error.code,
        status: error.response?.status,
        statusText: error.response?.statusText,
        apiMessage: error.response?.data?.error?.message,
        apiCode: error.response?.data?.error?.code,
      });
    }

    const originalRequest = error.config;
    const errorCode = error?.response?.data?.error?.code;

    // Handle specific error codes
    if (errorCode === "INVALID_RESPONSE_TOKEN") {
      console.error("Invalid response token");
      return Promise.reject(error);
    }

    // Don't attempt token refresh for email verification errors
    if (
      errorCode === "EMAIL_NOT_VERIFIED" ||
      errorCode === "email_not_verified"
    ) {
      console.log("Email not verified");
      return Promise.reject(error);
    }

    // Handle 401 Unauthorized
    if (error?.response?.status === 401) {
      // Don't attempt token refresh for login, register, or refresh-token endpoints
      const url = originalRequest.url || "";
      if (
        url.includes("/auth/login") ||
        url.includes("/auth/register") ||
        url.includes("/auth/refresh-token") ||
        url.includes("/auth/logout")
      ) {
        return Promise.reject(error);
      }

      if (originalRequest._retry) {
        // Already tried to refresh token, reject the request
        return Promise.reject(error);
      }

      // If we're already refreshing the token, add to queue
      if (isRefreshing) {
        return new Promise((resolve) => {
          addRefreshSubscriber((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            resolve(apiService(originalRequest));
          });
        });
      }

      // Mark request as retried and start token refresh
      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const newToken = await refreshAccessToken();
        originalRequest.headers.Authorization = `Bearer ${newToken}`;
        return apiService(originalRequest);
      } catch (refreshError) {
        console.error("Token refresh failed:", refreshError);
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  },
);

export default apiService;
