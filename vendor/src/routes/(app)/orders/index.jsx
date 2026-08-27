import Orders from "@/features/master/pages/Orders";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/(app)/orders/")({
  component: Orders,
});
