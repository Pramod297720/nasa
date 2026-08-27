import Vendors from "@/features/master/pages/Vendors";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/(app)/master/vendors/")({
  component: Vendors,
});
