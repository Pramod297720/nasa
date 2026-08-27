import React from "react";
import { useQuery } from "@tanstack/react-query";
import masterContentService from "@/services/masterContentService";

import { createFileRoute } from "@tanstack/react-router";
import PDFViewer from "@/components/PDFViewer/PDFViewer";

export const Route = createFileRoute("/(non-app)/terms-and-conditions")({
  component: TermsAndConditions,
});

export default function TermsAndConditions() {
  // Fetch terms_and_conditions from masterContentService
  const {
    data: termsContent,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["masterContent", "terms_and_conditions"],
    queryFn: async () => {
      const result = await masterContentService.getMasterContentByKey(
        "terms_and_conditions"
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
      <h1 className="text-2xl font-bold ">Terms and Conditions</h1>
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
        <PDFViewer pdf={fileUrl} />
      ) : (
        <div className="text-gray-500">Terms document not available.</div>
      )}
    </div>
  );
}
