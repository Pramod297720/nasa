import ProductDetail from "@/features/master/pages/ProductDetail";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/(app)/inventory/products/$productId")({
  component: ProductDetail,
  loader: ({ params }) => {
    return { productId: params.productId };
  },
});
