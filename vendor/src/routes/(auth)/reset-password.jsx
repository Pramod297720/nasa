import ResetPassword from "@/features/authentication/pages/ResetPasswordPage";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

export const Route = createFileRoute("/(auth)/reset-password")({
  component: ResetPassword,
  validateSearch: z.object({
    token: z.string().min(10),
  }),
});
