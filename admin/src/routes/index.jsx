// src/routes/index.jsx
import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  beforeLoad: ({ context }) => {
    // Wait for auth to be ready
    if (!context.auth?.authReady) {
      throw new Promise((resolve) => {
        const checkAuthReady = () => {
          if (context.auth?.authReady) {
            resolve();
          } else {
            setTimeout(checkAuthReady, 100);
          }
        };
        checkAuthReady();
      });
    }

    // Redirect based on authentication status
    if (context.auth?.loggedInUser) {
      throw redirect({ to: "/dashboard" });
    } else {
      throw redirect({ to: "/login" });
    }
  },
});
