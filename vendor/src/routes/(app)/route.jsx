import { createFileRoute, redirect } from "@tanstack/react-router";
import MainLayout from "../../layouts/MainLayout";

export const Route = createFileRoute("/(app)")({
  component: MainLayout,

  loader: async ({ context }) => {
    if (!context.auth.authReady) {
      throw new Promise(() => {});
    }

    if (!context.auth.loggedInUser) {
      throw redirect({ to: "/login" });
    }
  },
});
