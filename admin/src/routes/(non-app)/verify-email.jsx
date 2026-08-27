import EmailVerifyPage from "@/features/authentication/pages/EmailVerifyPage";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

export const Route = createFileRoute("/(non-app)/verify-email")({
  component: EmailVerifyPage,
  validateSearch: z.object({
    token: z.string().min(10),
  }),
});
