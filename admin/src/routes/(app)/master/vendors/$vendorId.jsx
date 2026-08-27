import VendorProfile from "@/features/master/pages/VendorProfile";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/(app)/master/vendors/$vendorId")({
  component: VendorProfile,
  loader: ({ params }) => {
    return { vendorId: params.vendorId };
  },
});
