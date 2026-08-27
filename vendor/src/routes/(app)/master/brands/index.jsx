import Brands from "@/features/master/pages/Brands";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/(app)/master/categories copy/")({
  component: Brands,
});
