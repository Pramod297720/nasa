import { AuthUIProvider, useAuthUI } from "@/context/AuthUIContext";
import EmailVerificationModal from "@/features/authentication/pages/EmailVerificationModal";
import { Outlet } from "@tanstack/react-router";
import React from "react";

const LayoutWrapper = () => {
  const {
    openEmailVerificationModal,
    setOpenEmailVerificationModal,
    pendingEmail,
  } = useAuthUI();

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50/30 to-purple-50/20">
      {/* Background Pattern */}
      <div className="absolute inset-0 bg-grid-pattern opacity-3"></div>

      {/* Header */}
      <header className="relative z-10 bg-white/60 backdrop-blur-md border-b border-gray-200/30 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-14 sm:h-16">
            {/* Logo */}
            <div className="flex items-center space-x-2 sm:space-x-3">
              <img
                src="/assets/logo.png"
                alt="Nasa E-Commerse Logo"
                className="w-8 h-8 sm:w-10 sm:h-10 object-contain"
                onError={(e) => {
                  e.target.style.display = "none";
                }}
              />
              <div>
                <h1 className="text-lg sm:text-xl font-semibold text-gray-800">
                  Nasa E-Commerse
                </h1>
                <p className="text-xs text-gray-600 hidden sm:block">
                  Admin Portal
                </p>
              </div>
            </div>

            {/* Optional Navigation */}
            <div className="flex items-center space-x-3 sm:space-x-4 lg:space-x-6">
              <a
                href="#"
                className="text-xs sm:text-sm text-gray-500 hover:text-gray-700 transition-colors"
              >
                Support
              </a>
              <a
                href="#"
                className="text-xs sm:text-sm text-gray-500 hover:text-gray-700 transition-colors"
              >
                Documentation
              </a>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex-1">
        <div className="min-h-[calc(100vh-4rem)] flex flex-col lg:flex-row">
          {/* Left Side - Branding/Info */}
          <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-slate-100 via-blue-50 to-indigo-100 relative overflow-hidden">
            {/* Background Pattern */}
            <div className="absolute inset-0 bg-white/20"></div>
            <div className="absolute inset-0 bg-gradient-to-br from-transparent via-transparent to-slate-200/30"></div>

            {/* Floating Elements */}
            <div className="absolute top-20 left-20 w-32 h-32 bg-blue-200/20 rounded-full blur-xl"></div>
            <div className="absolute bottom-20 right-20 w-40 h-40 bg-indigo-200/20 rounded-full blur-xl"></div>
            <div className="absolute top-1/2 left-1/3 w-24 h-24 bg-slate-200/15 rounded-full blur-lg"></div>

            {/* Content */}
            <div className="relative z-10 flex flex-col justify-center px-8 xl:px-16">
              <div className="max-w-md">
                {/* Logo */}
                <div className="mb-8">
                  <img
                    src="/assets/logo.png"
                    alt="Nasa E-Commerse Logo"
                    className="w-24 xl:w-32 h-24 xl:h-32 object-contain"
                    onError={(e) => {
                      e.target.style.display = "none";
                    }}
                  />
                </div>

                <h2 className="text-2xl xl:text-4xl font-semibold mb-6 leading-tight text-gray-800">
                  Welcome to
                  <span className="block text-slate-600">Nasa E-Commerse</span>
                </h2>
                <p className="text-base xl:text-lg text-gray-600 mb-8 leading-relaxed">
                  Streamline your e-commerce operations with our powerful admin
                  dashboard.
                </p>

                {/* Features */}
                <div className="space-y-3 xl:space-y-4">
                  <div className="flex items-center space-x-3">
                    <div className="w-2 h-2 bg-blue-400 rounded-full flex-shrink-0"></div>
                    <span className="text-sm xl:text-base text-gray-600">
                      Real-time analytics and insights
                    </span>
                  </div>
                  <div className="flex items-center space-x-3">
                    <div className="w-2 h-2 bg-indigo-400 rounded-full flex-shrink-0"></div>
                    <span className="text-sm xl:text-base text-gray-600">
                      Comprehensive inventory management
                    </span>
                  </div>
                  <div className="flex items-center space-x-3">
                    <div className="w-2 h-2 bg-slate-400 rounded-full flex-shrink-0"></div>
                    <span className="text-sm xl:text-base text-gray-600">
                      Secure and scalable platform
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Side - Auth Forms */}
          <div className="flex-1 lg:w-1/2 flex items-center justify-center p-4 sm:p-6 lg:p-8 xl:p-12">
            <div className="w-full max-w-sm sm:max-w-md">
              {/* Mobile Logo */}
              <div className="lg:hidden text-center mb-6 sm:mb-8">
                <div className="inline-flex flex-col items-center space-y-2 sm:space-y-3">
                  <img
                    src="/assets/logo.png"
                    alt="Nasa E-Commerse Logo"
                    className="w-12 h-12 sm:w-16 sm:h-16 object-contain"
                    onError={(e) => {
                      e.target.style.display = "none";
                    }}
                  />
                  <div>
                    <h1 className="text-xl sm:text-2xl font-semibold text-gray-800">
                      Nasa E-Commerse
                    </h1>
                    <p className="text-xs sm:text-sm text-gray-600">
                      Admin Portal
                    </p>
                  </div>
                </div>
              </div>

              {/* Auth Form Container */}
              <div className="bg-white/80 backdrop-blur-sm rounded-xl shadow-lg border border-gray-200/50 p-6 sm:p-8 lg:p-10">
                <Outlet />
              </div>

              {/* Footer Links */}
              <div className="mt-6 sm:mt-8 text-center">
                <div className="flex flex-wrap justify-center gap-4 sm:gap-6 text-xs sm:text-sm text-gray-400">
                  <a href="#" className="hover:text-gray-600 transition-colors">
                    Privacy Policy
                  </a>
                  <a href="#" className="hover:text-gray-600 transition-colors">
                    Terms of Service
                  </a>
                  <a href="#" className="hover:text-gray-600 transition-colors">
                    Contact
                  </a>
                </div>
                <p className="mt-3 sm:mt-4 text-xs text-gray-400">
                  © 2025 Nasa E-Commerse. All rights reserved.
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>

      <EmailVerificationModal
        isOpen={openEmailVerificationModal}
        onClose={() => setOpenEmailVerificationModal(false)}
        email={pendingEmail}
      />
    </div>
  );
};
const AuthLayout = () => {
  return (
    <AuthUIProvider>
      <LayoutWrapper />
    </AuthUIProvider>
  );
};

export default AuthLayout;
