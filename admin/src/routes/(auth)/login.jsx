import { createFileRoute } from "@tanstack/react-router";
import LoginPage from "@/features/authentication/pages/LoginPage";

export const Route = createFileRoute("/(auth)/login")({
  component: LoginPage,
});
