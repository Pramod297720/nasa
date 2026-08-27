import MyProfile from "@/features/master/pages/MyProfile";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/(app)/my-profile")({
  component: MyProfile,
});
