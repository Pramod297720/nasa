import { createFileRoute } from "@tanstack/react-router";
import MySettlements from "@/features/master/pages/MySettlements";

export const Route = createFileRoute("/(app)/orders/my-settlements/")({
  component: MySettlements,
});
