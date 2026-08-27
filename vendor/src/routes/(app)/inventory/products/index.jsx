import { createFileRoute } from "@tanstack/react-router";
import Products from "@/features/master/pages/Products";

export const Route = createFileRoute("/(app)/inventory/products/")({
  component: Products,
});
