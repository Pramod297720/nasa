import ServiceSubCategories from "@/features/master/pages/ServiceSubCategories";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/(app)/master/service-subcategories/")({
  component: ServiceSubCategories,
});
