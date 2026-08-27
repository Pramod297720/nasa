import StockAdditions from "@/features/master/pages/StockAdditions";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/(app)/inventory/stock-addition/")({
  component: StockAdditions,
});
