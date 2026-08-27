import VendorEmailVerifyPage from "@/features/authentication/pages/VendorEmailVerifyPage";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

export const Route = createFileRoute("/(non-app)/verify-vendor-email")({
  component: VendorEmailVerifyPage,
  validateSearch: z.object({
    token: z.string().min(10),
  }),
});
