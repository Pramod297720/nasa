import React from "react";
import { useQuery } from "@tanstack/react-query";
import masterContentService from "@/services/masterContentService";

import { createFileRoute } from "@tanstack/react-router";
import PDFViewer from "@/components/PDFViewer/PDFViewer";

export const Route = createFileRoute("/(app)/terms/service-provider-terms")({
  component: ServiceProviderTerms,
});

export default function ServiceProviderTerms() {
  // Fetch service_provider_terms from masterContentService
  const {
    data: termsContent,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["masterContent", "service_provider_terms"],
    queryFn: async () => {
      const result = await masterContentService.getMasterContentByKey(
        "service_provider_terms"
      );
      return result.data;
    },
    staleTime: 10 * 60 * 1000,
    cacheTime: 15 * 60 * 1000,
  });

  if (isLoading) {
    return <div className="p-6">Loading terms...</div>;
  }
  if (error) {
    return <div className="p-6 text-red-600">Failed to load terms.</div>;
  }

  // Expecting termsContent.file.url to be a PDF or HTML document
  const fileUrl = termsContent?.files[0]?.url;

  return (
    <div className="p-6 max-w-full mx-auto">
      <h1 className="text-2xl font-bold ">Service Provider Terms</h1>
      <p className="mb-4">
        Last Updated{" "}
        {new Date(termsContent?.updatedAt).toLocaleDateString("en-US", {
          weekday: "long",
          year: "numeric",
          month: "long",
          day: "numeric",
        })}
      </p>
      {fileUrl ? (
        // <iframe
        //   src={fileUrl}
        //   title="Vendor Commission & Payment Terms"
        //   className="w-full min-h-[600px] border rounded"
        // />
        <PDFViewer pdf={fileUrl} />
      ) : (
        <div className="text-gray-500">Terms document not available.</div>
      )}
    </div>
  );
}
