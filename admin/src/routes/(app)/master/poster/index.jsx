import Posters from "@/features/master/pages/Posters";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/(app)/master/uom copy/")({
  component: Posters,
});
