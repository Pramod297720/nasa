// src/AuthProvider.jsx

import { createContext, useEffect, useState, useMemo } from "react";
import authService from "./authService";
import { getCookie, deleteCookie } from "@/lib/utils/cookieUtils";
import wishlistService from "@/lib/services/wishlistService";

const AuthContext = createContext();

let currentUser = null;

export const getAuthContext = () => {
  return { loggedInUser: currentUser };
};

const AuthProvider = ({ children }) => {
  const [loggedInUser, setLoggedInUser] = useState(null);

  useEffect(() => {
    const initializeUser = async () => {
      try {
        const refreshToken = getCookie("refreshToken");
        const accessToken = getCookie("accessToken");

        if (!refreshToken) {
          setLoggedInUser(null);
          return;
        }

        try {
          // Try to get user data with current access token
          const data = await authService.fetchMe();
          setLoggedInUser(data?.user || null);
        } catch (error) {
          if (error?.response?.status === 401 && accessToken) {
            try {
              // Try to refresh the token
              await authService.refreshToken();
              // Retry fetching user data with new token
              const retryData = await authService.fetchMe();
              setLoggedInUser(retryData?.user || null);
              return;
            } catch (refreshError) {
              console.error("Token refresh failed:", refreshError);
              // If refresh fails, clear auth state
              await authService.logout();
            }
          }
          setLoggedInUser(null);
        }
      } catch (error) {
        console.error("Error initializing user: ", error);
        setLoggedInUser(null);
      }
    };
    initializeUser();
  }, []);

  const login = async ({ email, password, googleToken }) => {
    try {
      const response = await authService.login({ email, password });
      if (response?.user) {
        setLoggedInUser(response.user);
        // Sync the wishlist with the logged-in user
        try {
          await wishlistService.syncWishlistWithLocalStorage();
        } catch (e) {
          console.error("Wishlist sync failed:", e);
        }
        return { user: response.user, message: response.message };
      }
      throw new Error("Invalid credentials or response");
    } catch (error) {
      console.error("Login error: ", error);
      throw error;
    }
  };

  const handleGoogleLogin = () => {
    const currentPath = window.location.pathname;
    const googleLoginUrl = `${window.location.origin}/api/auth/google?state=${encodeURIComponent(currentPath)}&prompt=select_account`;
    const popup = window.open(googleLoginUrl, "_blank", "width=500,height=600");

    // Listen for message from popup
    const handleMessage = async (event) => {
      if (event.origin !== window.location.origin) return;
      if (event.data.type === "GOOGLE_AUTH_SUCCESS") {
        await refreshUser();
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

  const requestPasswordReset = async ({ email }) => {
    try {
      const response = await authService.requestPasswordReset(email);
      return response;
    } catch (error) {
      console.error("Error requesting password reset: ", error);
    }
  };

  const logout = async () => {
    try {
      const response = await authService.logout();
      setLoggedInUser(null);
      if (response) {
        deleteCookie("accessToken");
        deleteCookie("refreshToken");
      }
    } catch (error) {
      console.error("Error logging out: ", error);
    }
  };
  const refreshUser = async () => {
    try {
      const data = await authService.fetchMe();
      setLoggedInUser(data?.user || null);
    } catch (error) {
      console.error("Error refreshing user: ", error);
      return;
    }
  };

  const contextValue = useMemo(
    () => ({
      loggedInUser,
      login,
      logout,
      handleGoogleLogin,
      requestPasswordReset,
      refreshUser,
    }),
    [
      loggedInUser,
      login,
      logout,
      handleGoogleLogin,
      requestPasswordReset,
      refreshUser,
    ],
  );

  return (
    <AuthContext.Provider value={contextValue}>{children}</AuthContext.Provider>
  );
};

export { AuthContext, AuthProvider };
