import SubCategories from "@/features/master/pages/SubCategories.jsx";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/(app)/master/sub-categories/")({
  component: SubCategories,
});
