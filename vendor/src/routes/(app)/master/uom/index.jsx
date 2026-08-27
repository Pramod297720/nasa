import Uoms from "@/features/master/pages/Uoms";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/(app)/master/uom/")({
  component: Uoms,
});
