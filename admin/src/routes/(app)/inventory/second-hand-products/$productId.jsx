import SecondHandProductDetail from "@/features/master/pages/SecondHandProductDetail";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute(
  "/(app)/inventory/second-hand-products/$productId"
)({
  component: SecondHandProductDetail,
  loader: ({ params }) => {
    return { productId: params.productId };
  },
});
