import Groups from "@/features/master/pages/Groups";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/(app)/master/groups/")({
  component: Groups,
});
