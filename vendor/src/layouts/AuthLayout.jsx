import { Outlet } from "@tanstack/react-router";
import React from "react";
import Logo from "../../public/assets/logo.png"; // ✅ adjust path if needed
import TermsHeader from "@/components/TermsHeader";
import LoginFormIllustration from "../../public/assets/login_form_illustration.png";

const AuthLayout = () => {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col w-full">
      <TermsHeader />
      <main className="flex-1 w-full flex flex-col md:flex-row items-stretch justify-center gap-0 md:gap-8">
        {/* Left side illustration (desktop only, full width on mobile) */}
        <div className="hidden md:flex md:w-1/2 bg-blue-50 items-center justify-center rounded-lg">
          <div className="max-w-md text-center p-8">
            <img
              src={LoginFormIllustration}
              alt="Login Form Illustration"
              className="w-full"
            />
            <h2 className="text-2xl font-bold mt-4 text-gray-700">
              Join as a Vendor
            </h2>
            <p className="mt-2 text-gray-500">
              Expand your business with our platform
            </p>
          </div>
        </div>
        {/* Right side form (full width on mobile, half on desktop) */}
        <div className="w-full md:w-1/2 flex items-center justify-center p-0 md:p-6">
          <div className="max-w-md w-full">
            <Outlet />
          </div>
        </div>
      </main>
    </div>
  );
};

// ...existing code...
export default AuthLayout;
