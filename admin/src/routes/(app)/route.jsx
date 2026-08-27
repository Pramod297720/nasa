import { createFileRoute, redirect } from "@tanstack/react-router";
import MainLayout from "../../layouts/MainLayout";
import { USERROLES } from "@/utils/constants";

export const Route = createFileRoute("/(app)")({
  component: MainLayout,

  loader: async ({ context }) => {
    if (!context.auth.authReady) {
      throw new Promise(() => {});
    }

    if (!context.auth.loggedInUser) {
      console.log("User not logged in, redirecting to login page");
      throw redirect({ to: "/login" });
    }

    if (
      !context.auth.loggedInUser.role ||
      (context.auth.loggedInUser.role !== USERROLES.ADMIN &&
        context.auth.loggedInUser.role !== USERROLES.SUPERADMIN)
    ) {
      context.auth.logout();
      throw redirect({ to: "/login" });
    }
  },
});
