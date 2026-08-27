import ServiceCategories from "@/features/master/pages/ServiceCategories";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/(app)/master/service-categories/")({
  component: ServiceCategories,
});
