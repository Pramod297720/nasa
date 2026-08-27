import apiService from "@/lib/services/apiService";
import { getCookie, setCookie, deleteCookie } from "@/lib/utils/cookieUtils";
import wishlistService from "@/lib/services/wishlistService";

const authService = {
  register: async (credentials) => {
    try {
      const response = await apiService.post("/auth/register", credentials);
      return response.data;
    } catch (error) {
      console.error("Error in register:", error);
      throw error;
    }
  },
  login: async (credentials) => {
    try {
      const response = await apiService.post("/auth/login", credentials, {
        withCredentials: true,
      });
      const accessToken = response.data.accessToken;
      const refreshToken = response.data.refreshToken;
      setCookie(
        "accessToken",
        accessToken.token,
        accessToken.expiresIn,
        "seconds",
      );
      setCookie(
        "refreshToken",
        refreshToken.token,
        refreshToken.expiresIn,
        "seconds",
      );

      // Clear wishlist from local storage
      wishlistService.localClearWishlist();

      return response.data;
    } catch (error) {
      console.error("Login error: ", error);
      throw error;
    }
  },
  refreshToken: async () => {
    try {
      const response = await apiService.post(
        "auth/refresh-token",
        {
          refreshToken: getCookie("refreshToken"),
        },
        {
          withCredentials: true,
        },
      );
      const accessToken = response.data.accessToken;
      setCookie(
        "accessToken",
        accessToken.token,
        accessToken.expiresIn,
        "seconds",
      );

      return response.data;
    } catch (error) {
      console.error("Error refreshing token:", error);
      throw error;
    }
  },
  fetchMe: async () => {
    try {
      const response = await apiService.get("auth/me");
      return response.data;
    } catch (error) {
      console.error("Error fetching me: ", error);
      throw error;
    }
  },
  resendVerificationEmail: async (email) => {
    try {
      const response = await apiService.post("auth/resend-verification-email", {
        email,
      });
      return response.data;
    } catch (error) {
      throw error;
    }
  },
  verifyEmailToken: async (token) => {
    try {
      const response = await apiService.get(`auth/verify-email?token=${token}`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },
  requestPasswordReset: async (email) => {
    try {
      const response = await apiService.post("auth/forgot-password", {
        email: email,
      });
      return response.data;
    } catch (error) {
      console.error("Error requesting password reset:", error);
      throw error;
    }
  },
  updateMe: async (data) => {
    try {
      const response = await apiService.put("auth/me", data, {
        withCredentials: true,
      });
      return response.data;
    } catch (error) {
      throw error;
    }
  },
  verifyPasswordResetToken: async (resetPasswordToken) => {
    try {
      const response = await apiService.get(
        `auth/verify-password-reset-token/${resetPasswordToken}`,
      );
      return response.data;
    } catch (error) {
      console.error("Error verifying password reset token:", error);
      throw error;
    }
  },
  resetPassword: async (resetPasswordToken, newPassword) => {
    try {
      const response = await apiService.post(`auth/reset-password`, {
        token: resetPasswordToken,
        newPassword,
      });
      return response.data;
    } catch (error) {
      throw error;
    }
  },
  logout: async () => {
    try {
      const response = await apiService.post("auth/logout", null, {
        withCredentials: true,
      });
      return response.data;
    } catch (error) {
      console.error("Error logging out: ", error);
      throw error;
    }
  },
};
export default authService;
