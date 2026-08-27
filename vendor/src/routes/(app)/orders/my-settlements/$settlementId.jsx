import { createFileRoute } from "@tanstack/react-router";
import MySettlementDetail from "@/features/master/pages/MySettlementDetail";

export const Route = createFileRoute(
  "/(app)/orders/my-settlements/$settlementId",
)({
  component: MySettlementDetail,
  loader: ({ params }) => {
    return { settlementId: params.settlementId };
  },
});
