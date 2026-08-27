import EmailSentPage from "@/features/authentication/pages/EmailSentPage";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/(non-app)/email-sent")({
  component: EmailSentPage,
});
