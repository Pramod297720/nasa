// src/AuthProvider.jsx

import { createContext, useEffect, useState } from "react";
import authService from "./authService";
import { deleteCookie } from "@/utils/cookieUtils";

const AuthContext = createContext();

let currentUser = null;

export const getAuthContext = () => {
  return { loggedInUser: currentUser };
};

const AuthProvider = ({ children }) => {
  const [loggedInUser, setLoggedInUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    const initializeUser = async () => {
      try {
        const data = await authService.fetchMe();
        setLoggedInUser(data?.user || null);
      } catch (error) {
        handleAuthError(error);
      } finally {
        setAuthReady(true);
      }
    };
    initializeUser();
  }, []);

  const handleAuthError = (error) => {
    console.error("Authentication error: ", error);
    return null;
  };

  // const login = async ({ email, password, googleToken }) => {
  //   try {
  //     const response = await authService.login({ email, password });
  //     console.log("response: ", response);
  //     if (response?.user) {
  //       setLoggedInUser(response.user);
  //       // sync the wishlist with the logged-in user
  //       return { user: response.user, message: response.message };
  //     }
  //     throw new Error("Invalid credentials or response");
  //   } catch (error) {
  //     handleAuthError(error);
  //     return false;
  //   }
  // };
  const login = async ({ email, password, googleToken }) => {
    try {
      const response = await authService.login({ email, password });
      if (response?.user) {
        setLoggedInUser(response.user);
        return { user: response.user, message: response.message };
      }
      throw new Error("Invalid credentials or response");
    } catch (error) {
      console.error("Login error: ", error);
      throw error;
    }
  };

  const requestPasswordReset = async ({ email }) => {
    try {
      const response = await authService.requestPasswordReset(email);
      return response;
    } catch (error) {
      handleAuthError(error);
      return false;
    }
  };

  const logout = async () => {
    try {
      const response = await authService.logout();
      if (response) {
        deleteCookie("accessToken");
        deleteCookie("refreshToken");
      }
      setLoggedInUser(null);
      currentUser = null;
      return response;
    } catch (error) {
      deleteCookie("accessToken");
      deleteCookie("refreshToken");

      setLoggedInUser(null);
      handleAuthError(error);
    }
  };
  const refreshUser = async () => {
    try {
      const data = await authService.fetchMe();
      setLoggedInUser(data?.user || null);
    } catch (error) {
      handleAuthError(error);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        authReady,
        loggedInUser,
        login,
        logout,
        requestPasswordReset,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export { AuthContext, AuthProvider };
