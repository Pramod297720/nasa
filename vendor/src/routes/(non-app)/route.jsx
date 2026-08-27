import { createFileRoute } from "@tanstack/react-router";
import TermsLayout from "@/layouts/TermsLayout";

export const Route = createFileRoute("/(non-app)")({
  component: TermsLayout,
});
