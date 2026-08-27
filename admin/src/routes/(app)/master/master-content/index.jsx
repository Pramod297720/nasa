import MasterContent from "@/features/master/pages/MasterContent";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/(app)/master/master-content/")({
  component: MasterContent,
});
