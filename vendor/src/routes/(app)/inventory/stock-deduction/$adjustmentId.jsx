import StockDeductionForm from "@/features/master/pages/StockDeductionForm";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute(
  "/(app)/inventory/stock-deduction/$adjustmentId"
)({
  component: StockDeductionForm,
  loader: ({ params }) => {
    return { adjustmentId: params.adjustmentId };
  },
});
