import OrderDetail from "@/features/master/pages/OrderDetail";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/(app)/orders/$orderId")({
  component: OrderDetail,
  loader: ({ params }) => {
    return { orderId: params.orderId };
  },
});
