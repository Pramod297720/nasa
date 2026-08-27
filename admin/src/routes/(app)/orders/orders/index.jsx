import { createFileRoute } from "@tanstack/react-router";
import Orders from "@/features/master/pages/Orders/Orders";

export const Route = createFileRoute("/(app)/orders/orders/")({
  component: Orders,
});
