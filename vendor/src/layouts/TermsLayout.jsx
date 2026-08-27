import React from "react";
import TermsHeader from "@/components/TermsHeader";
import { Outlet } from "@tanstack/react-router";

export default function TermsLayout() {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col w-full">
      <TermsHeader />
      <main className="flex-1 w-full px-0 sm:px-4 md:px-8 lg:px-16 xl:px-32">
        <Outlet />
      </main>
    </div>
  );
}
