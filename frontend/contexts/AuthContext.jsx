"use client";

import "@ant-design/v5-patch-for-react-19";
import { createContext, useContext, useEffect, useState } from "react";
import authService from "@/lib/services/authService";
import AuthModal from "@/components/auth/AuthModal";

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalView, setAuthModalView] = useState("login");

  // Initialize user on mount
  useEffect(() => {
    const initializeUser = async () => {
      try {
        const accessToken = authService.getAccessToken();

        if (!accessToken || authService.isTokenExpired(accessToken)) {
          setUser(null);
          setIsAuthenticated(false);
          setLoading(false);
          return;
        }

        try {
          // Try to get user data with current access token
          const data = await authService.fetchMe();
          setUser(data?.user || null);
          setIsAuthenticated(true);
        } catch (error) {
          if (error?.response?.status === 401) {
            try {
              // Try to refresh the token
              await authService.refreshToken();
              // Retry fetching user data with new token
              const retryData = await authService.fetchMe();
              setUser(retryData?.user || null);
              setIsAuthenticated(true);
              return;
            } catch (refreshError) {
              console.error("Token refresh failed:", refreshError);
              // If refresh fails, clear auth state
              await authService.logout();
            }
          }
          setUser(null);
          setIsAuthenticated(false);
        }
      } catch (error) {
        console.error("Auth initialization error:", error);
        setUser(null);
        setIsAuthenticated(false);
      } finally {
        setLoading(false);
      }
    };

    initializeUser();
  }, []);

  const login = async (credentials) => {
    try {
      const response = await authService.login(credentials);
      setUser(response.user || null);
      setIsAuthenticated(true);
      return response;
    } catch (error) {
      console.error("Login error:", error);
      throw error;
    }
  };

  const register = async (credentials) => {
    try {
      const response = await authService.register(credentials);
      return response;
    } catch (error) {
      console.error("Register error:", error);
      throw error;
    }
  };

  const requestPasswordReset = async (email) => {
    return authService.requestPasswordReset(email);
  };

  const logout = async () => {
    try {
      await authService.logout();
    } catch (error) {
      console.error("Logout error:", error);
    } finally {
      setUser(null);
      setIsAuthenticated(false);
    }
  };

  const updateProfile = async (data) => {
    try {
      const response = await authService.updateMe(data);
      await fetchUser();
      return response;
    } catch (error) {
      console.error("Update profile error:", error);
      throw error;
    }
  };

  const fetchUser = async () => {
    try {
      const data = await authService.fetchMe();
      setUser(data?.user || null);
      setIsAuthenticated(true);
      return data;
    } catch (error) {
      console.error("Fetch user error:", error);
      setUser(null);
      setIsAuthenticated(false);
      throw error;
    }
  };

  const handleGoogleLogin = () => {
    const currentPath = window.location.pathname;
    const googleLoginUrl = `http://localhost:3000/api/auth/google?state=${encodeURIComponent(currentPath)}&prompt=select_account`;
    const popup = window.open(googleLoginUrl, "_blank", "width=500,height=600");

    // Listen for message from popup
    const handleMessage = async (event) => {
      if (event.origin !== "http://localhost:3000") return;
      if (event.data.type === "GOOGLE_AUTH_SUCCESS") {
        await fetchUser();
        popup.close();
      }
    };

    window.addEventListener("message", handleMessage);

    // Clean up
    const interval = setInterval(() => {
      if (popup.closed) {
        clearInterval(interval);
        window.removeEventListener("message", handleMessage);
      }
    }, 500);
  };

  const value = {
    user,
    loading,
    isAuthenticated,
    login,
    register,
    requestPasswordReset,
    logout,
    updateProfile,
    // Auth modal controls
    isAuthModalOpen,
    authModalView,
    openAuthModal: (view = "login") => {
      setAuthModalView(view);
      setIsAuthModalOpen(true);
    },
    closeAuthModal: () => {
      setIsAuthModalOpen(false);
    },
    // Additional helper functions
    fetchUser,
    handleGoogleLogin,
    // Token helpers
    getAccessToken: authService.getAccessToken,
    getRefreshToken: authService.getRefreshToken,
    isTokenExpired: authService.isTokenExpired,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        initialView={authModalView}
      />
    </AuthContext.Provider>
  );
};

export default AuthProvider;
