import InboxPage from "@/features/dashboard/pages/InboxPage";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/(app)/inbox")({
  component: RouteComponent,
});

function RouteComponent() {
  return <InboxPage />;
}
