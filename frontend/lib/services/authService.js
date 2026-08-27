import apiService from "./apiService";

const authService = {
  // Token Management Helpers
  getAccessToken: () => {
    if (typeof window === "undefined") return null;
    try {
      const token = localStorage.getItem("accessToken");
      return token ? JSON.parse(token) : null;
    } catch {
      return null;
    }
  },

  getRefreshToken: () => {
    if (typeof window === "undefined") return null;
    try {
      const token = localStorage.getItem("refreshToken");
      return token ? JSON.parse(token) : null;
    } catch {
      return null;
    }
  },

  setTokens: (accessToken, refreshToken) => {
    if (typeof window === "undefined") return;
    if (accessToken) {
      localStorage.setItem("accessToken", JSON.stringify(accessToken));
    }
    if (refreshToken) {
      localStorage.setItem("refreshToken", JSON.stringify(refreshToken));
    }
  },

  clearTokens: () => {
    if (typeof window === "undefined") return;
    localStorage.removeItem("accessToken");
    localStorage.removeItem("refreshToken");
  },

  isTokenExpired: (token) => {
    if (!token) return true;
    try {
      // If token is a string, try to parse it
      const tokenObj = typeof token === "string" ? JSON.parse(token) : token;

      // If token has an expiresAt property
      if (tokenObj.expiresAt) {
        return new Date(tokenObj.expiresAt) <= new Date();
      }

      // If token is a JWT, decode and check expiry
      if (typeof tokenObj === "string" && tokenObj.includes(".")) {
        const payload = JSON.parse(atob(tokenObj.split(".")[1]));
        return payload.exp * 1000 <= Date.now();
      }

      return false;
    } catch (error) {
      console.error("Error checking token expiry:", error);
      return true;
    }
  },

  // Authentication Methods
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

      const { accessToken, refreshToken } = response.data;

      // Store tokens
      authService.setTokens(accessToken, refreshToken);

      return response.data;
    } catch (error) {
      console.error("Login error:", error);
      throw error;
    }
  },

  logout: async () => {
    try {
      await apiService.post("/auth/logout", null, {
        withCredentials: true,
      });
    } catch (error) {
      console.error("Error logging out:", error);
    } finally {
      authService.clearTokens();
    }
  },

  refreshToken: async () => {
    try {
      const refreshToken = authService.getRefreshToken();

      if (!refreshToken) {
        throw new Error("No refresh token available");
      }

      const response = await apiService.post(
        "/auth/refresh-token",
        {
          refreshToken:
            typeof refreshToken === "object"
              ? refreshToken.token
              : refreshToken,
        },
        {
          withCredentials: true,
        },
      );

      const { accessToken, refreshToken: newRefreshToken } = response.data;

      // Store new tokens
      authService.setTokens(accessToken, newRefreshToken);

      return response.data;
    } catch (error) {
      console.error("Error refreshing token:", error);
      authService.clearTokens();
      throw error;
    }
  },

  // User Methods
  fetchMe: async () => {
    const response = await apiService.get("/auth/me");
    return response.data;
  },

  updateMe: async (data) => {
    try {
      const response = await apiService.put("/auth/me", data, {
        withCredentials: true,
      });
      return response.data;
    } catch (error) {
      console.error("Error updating profile:", error);
      throw error;
    }
  },

  // Email Verification
  resendVerificationEmail: async (email) => {
    try {
      const response = await apiService.post(
        "/auth/resend-verification-email",
        { email },
      );
      return response.data;
    } catch (error) {
      console.error("Error resending verification email:", error);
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
      console.error("Error verifying email token:", error);
      throw error;
    }
  },

  // Password Reset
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
      console.error("Error resetting password:", error);
      throw error;
    }
  },
};

export default authService;
