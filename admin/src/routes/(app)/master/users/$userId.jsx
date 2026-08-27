import UserDetail from "@/features/master/pages/UserDetail";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/(app)/master/users/$userId")({
  component: UserDetail,
  loader: ({ params }) => {
    return { userId: params.userId };
  },
});
