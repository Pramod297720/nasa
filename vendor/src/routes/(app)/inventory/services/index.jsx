import { createFileRoute } from "@tanstack/react-router";
import Services from "@/features/master/pages/Services";

export const Route = createFileRoute("/(app)/inventory/services/")({
  component: Services,
});
