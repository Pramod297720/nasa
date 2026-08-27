import Categories from "@/features/master/pages/Categories";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/(app)/master/categories/")({
  component: Categories,
});
