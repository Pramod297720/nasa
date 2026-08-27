import { createFileRoute } from "@tanstack/react-router";
import SecondHandProducts from "@/features/master/pages/SecondHandProducts";
export const Route = createFileRoute("/(app)/inventory/second-hand-products/")({
  component: SecondHandProducts,
});
