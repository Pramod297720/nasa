import apiService from "../../../lib/services/apiService.js";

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

      // Store tokens in cookies (same as lib/services/authService)
      if (typeof window !== "undefined") {
        authService.setCookie(
          "accessToken",
          accessToken.token,
          accessToken.expiresIn,
          "seconds",
        );
        authService.setCookie(
          "refreshToken",
          refreshToken.token,
          refreshToken.expiresIn,
          "seconds",
        );
      }

      return response.data;
    } catch (error) {
      console.error("Login error: ", error);
      throw error;
    }
  },

  refreshToken: async () => {
    try {
      const refreshToken =
        typeof window !== "undefined"
          ? JSON.parse(localStorage.getItem("refreshToken") || "null")
          : null;

      if (!refreshToken) {
        throw new Error("No refresh token available");
      }

      const response = await apiService.post(
        "/auth/refresh-token",
        {
          refreshToken: refreshToken.token,
        },
        {
          withCredentials: true,
        },
      );

      const accessToken = response.data.accessToken;

      if (typeof window !== "undefined") {
        localStorage.setItem("accessToken", JSON.stringify(accessToken));
      }

      return response.data;
    } catch (error) {
      console.error("Error refreshing token:", error);
      throw error;
    }
  },

  fetchMe: async () => {
    try {
      const response = await apiService.get("/auth/me");
      return response.data;
    } catch (error) {
      console.error("Error fetching me: ", error);
      throw error;
    }
  },

  resendVerificationEmail: async (email) => {
    try {
      const response = await apiService.post(
        "/auth/resend-verification-email",
        { email },
      );
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  verifyEmailToken: async (token) => {
    try {
      const response = await apiService.get(
        `/auth/verify-email?token=${token}`,
      );
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  requestPasswordReset: async (email) => {
    try {
      const response = await apiService.post("/auth/forgot-password", {
        email,
      });
      return response.data;
    } catch (error) {
      console.error("Error requesting password reset:", error);
      throw error;
    }
  },

  updateMe: async (data) => {
    try {
      const response = await apiService.put("/auth/me", data, {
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
        `/auth/verify-password-reset-token/${resetPasswordToken}`,
      );
      return response.data;
    } catch (error) {
      console.error("Error verifying password reset token:", error);
      throw error;
    }
  },

  resetPassword: async (resetPasswordToken, newPassword) => {
    try {
      const response = await apiService.post("/auth/reset-password", {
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
      const response = await apiService.post("/auth/logout", null, {
        withCredentials: true,
      });

      // Clear tokens from localStorage
      if (typeof window !== "undefined") {
        localStorage.removeItem("accessToken");
        localStorage.removeItem("refreshToken");
      }

      return response.data;
    } catch (error) {
      console.error("Error logging out: ", error);
      // Even if API call fails, clear local tokens
      if (typeof window !== "undefined") {
        localStorage.removeItem("accessToken");
        localStorage.removeItem("refreshToken");
      }
      throw error;
    }
  },

  // Helper functions
  setCookie: (name, value, expires, unit = "minutes") => {
    if (typeof window === "undefined") return;
    const d = new Date();

    if (unit === "minutes") {
      d.setTime(d.getTime() + expires * 60 * 1000);
    } else if (unit === "seconds") {
      d.setTime(d.getTime() + expires * 1000);
    } else if (unit === "hours") {
      d.setTime(d.getTime() + expires * 60 * 60 * 1000);
    } else if (unit === "days") {
      d.setTime(d.getTime() + expires * 24 * 60 * 60 * 1000);
    }

    const expiresStr = "expires=" + d.toUTCString();
    document.cookie = `${name}=${value};${expiresStr};path=/`;
  },

  getCookie: (name) => {
    if (typeof window === "undefined") return null;
    const value = `; ${document.cookie}`;
    const parts = value.split(`; ${name}=`);
    if (parts.length === 2) {
      return parts.pop().split(";").shift();
    }
    return null;
  },

  deleteCookie: (name) => {
    if (typeof window === "undefined") return;
    authService.setCookie(name, "", -1);
  },

  getAccessToken: () => {
    if (typeof window !== "undefined") {
      const token = authService.getCookie("accessToken");
      return token;
    }
    return null;
  },

  getRefreshToken: () => {
    if (typeof window !== "undefined") {
      const token = authService.getCookie("refreshToken");
      return token;
    }
    return null;
  },

  isAuthenticated: () => {
    const token = authService.getAccessToken();
    return token && token.token;
  },

  // Token validation helper
  isTokenExpired: (token) => {
    if (!token || !token.expiresIn) return true;
    return Date.now() >= token.expiresIn * 1000;
  },
};

export default authService;
