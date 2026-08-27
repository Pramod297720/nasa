import Users from "@/features/master/pages/Users";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/(app)/master/users/")({
  component: Users,
});
