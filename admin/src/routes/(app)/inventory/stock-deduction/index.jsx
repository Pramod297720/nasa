import StockDeductions from "@/features/master/pages/StockDeductions";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/(app)/inventory/stock-deduction/")({
  component: StockDeductions,
});
