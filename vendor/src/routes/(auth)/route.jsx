import { createFileRoute, redirect } from "@tanstack/react-router";
import AuthLayout from "@/layouts/AuthLayout";

export const Route = createFileRoute("/(auth)")({
  component: AuthLayout,
  loader: async ({ context }) => {
    // If user is already logged in, redirect to dashboard
    if (context.auth?.authReady && context.auth?.loggedInUser) {
      throw redirect({ to: "/dashboard" });
    }
  },
});
