import StockAdditionForm from "@/features/master/pages/StockAdditionForm";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute(
  "/(app)/inventory/stock-addition/$adjustmentId"
)({
  component: StockAdditionForm,
  loader: ({ params }) => {
    return { adjustmentId: params.adjustmentId };
  },
});
