import ServiceDetail from "@/features/master/pages/ServiceDetail";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/(app)/inventory/services/$serviceId")({
  component: ServiceDetail,
  loader: ({ params }) => {
    return { serviceId: params.serviceId };
  },
});
