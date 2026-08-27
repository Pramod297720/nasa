import { createFileRoute } from "@tanstack/react-router";
import OrderDetail from "@/features/master/pages/Orders/OrderDetail";

export const Route = createFileRoute("/(app)/orders/orders/$orderId")({
  component: OrderDetail,
  loader: ({ params }) => {
    return { orderId: params.orderId };
  },
});
