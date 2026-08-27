import UserActivityLogs from "@/features/master/components/UserActivityLog/UserActivityLogs";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/(app)/system/user-activity-logs/")({
  component: UserActivityLogs,
});
