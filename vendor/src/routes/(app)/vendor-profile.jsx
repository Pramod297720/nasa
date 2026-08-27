import VendorProfile from "@/features/master/pages/VendorProfile";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/(app)/vendor-profile")({
  component: VendorProfile,
});
