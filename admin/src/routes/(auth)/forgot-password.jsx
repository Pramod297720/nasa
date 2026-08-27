import ForgotPasswordPage from "@/features/authentication/pages/ForgotPasswordPage";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/(auth)/forgot-password")({
  component: ForgotPasswordPage,
});
