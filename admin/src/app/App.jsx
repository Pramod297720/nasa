import React, { useEffect, useMemo } from "react";
import { RouterProvider, createRouter } from "@tanstack/react-router";
import "../index.css";
import "@ant-design/v5-patch-for-react-19"; //for antd 5 to react 19 compatibility

import { routeTree } from "../routeTree.gen";
import ErrorBoundary from "../error/ErrorBoundary";
import { AuthProvider } from "@/auth/AuthProvider";
import { useAuth } from "../auth/useAuth";
// queryClientProvidersz
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ToastContainer } from "react-toastify";
import { GoogleOAuthProvider } from "@react-oauth/google";
const clientID = import.meta.env.VITE_GOOGLE_CLIENT_ID;
const CauseErrorProvider = ({ children }) => {
  // This component is used to trigger an error in the error boundary
  // It is not necessary to use this component in the app
  // but it is included here to demonstrate the error handling (testing purposes)
  useEffect(() => {
    throw new Error("Error in CauseErrorProvider");
  }, []);
  return <div className="bg-black">{children}</div>;
};

const queryClient = new QueryClient();
const AppRouter = ({ auth }) => {
  const router = useMemo(
    () =>
      createRouter({
        routeTree,
        context: { auth },
      }),
    [auth],
  );

  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} context={{ auth }} />
    </QueryClientProvider>
  );
};

const InnerApp = () => {
  const auth = useAuth();
  if (auth === undefined) {
    return (
      <div className="p-10 text-center">Initializing authentication...</div>
    );
  }

  return (
    <ErrorBoundary>
      <AppRouter auth={auth} />
      {/* <CauseErrorProvider /> */}
      <ToastContainer position="top-center" />
    </ErrorBoundary>
  );
};

const App = () => {
  return (
    <GoogleOAuthProvider clientID={clientID}>
      <AuthProvider>
        <InnerApp />
      </AuthProvider>
    </GoogleOAuthProvider>
  );
};

export default App;
