import React, { useState } from "react";

// Add icons (Heroicons or emoji fallback)
const UserIcon = () => (
  <span className="inline-block align-middle mr-1" aria-hidden="true">
    👤
  </span>
);
const ExternalLinkIcon = () => (
  <span className="inline-block align-middle ml-1" aria-hidden="true">
    ↗️
  </span>
);
const HamburgerIcon = () => (
  <svg
    className="w-7 h-7"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    viewBox="0 0 24 24"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M4 6h16M4 12h16M4 18h16"
    />
  </svg>
);

// Dummy logo component, replace with your actual logo import if needed
function Logo() {
  return (
    <a href="/" className="flex items-center gap-2 min-w-0">
      <img
        src="/public/assets/logo.png"
        alt="Nasa Nepal Logo"
        className="h-8 w-8 min-w-8"
      />
      <span className="font-bold text-lg text-blue-700 truncate">
        Nasa Nepal
      </span>
    </a>
  );
}

export default function TermsHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  // Close menu on navigation
  const handleNavClick = () => setMenuOpen(false);
  return (
    <header className="w-full bg-white shadow-sm border-b mb-8 relative z-50">
      <div className="max-w-5xl mx-auto flex items-center justify-between gap-2 px-4 py-3 relative">
        <Logo />
        {/* Hamburger for mobile */}
        <button
          className="sm:hidden p-2 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
          aria-label="Open menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((v) => !v)}
        >
          <HamburgerIcon />
        </button>
        {/* Desktop nav */}
        <nav className="hidden sm:flex flex-row flex-wrap gap-4 items-center text-sm font-medium">
          <a
            href="/terms-and-conditions"
            className="hover:text-blue-600 transition whitespace-nowrap"
          >
            Terms &amp; Conditions
          </a>
          <a
            href="/privacy-policy"
            className="hover:text-blue-600 transition whitespace-nowrap"
          >
            Privacy Policy
          </a>
          <a
            href="mailto:admin@Nasa nepal.com"
            className="hover:text-blue-600 transition whitespace-nowrap"
          >
            Contact Admin
          </a>
          <a
            href="https://Nasa nepal.com"
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 py-1 rounded bg-blue-600 text-white hover:bg-blue-700 transition flex items-center whitespace-nowrap"
          >
            Go to Customer Portal
            <ExternalLinkIcon />
          </a>
          <a
            href="/login"
            className="px-3 py-1 rounded border border-blue-500 text-blue-600 bg-white hover:bg-blue-50 transition flex items-center whitespace-nowrap"
          >
            <UserIcon />
            Login
          </a>
        </nav>
        {/* Mobile nav overlay */}
        {menuOpen && (
          <>
            <div
              className="fixed inset-0 bg-black/30 z-40"
              onClick={handleNavClick}
              aria-label="Close menu"
              tabIndex={-1}
            ></div>
            <nav className="sm:hidden flex flex-col gap-2 px-4 py-4 animate-fade-in text-sm font-medium bg-white border-b absolute left-0 right-0 top-full z-50 shadow-lg">
              <a
                href="/terms-and-conditions"
                className="hover:text-blue-600 transition"
                onClick={handleNavClick}
              >
                Terms &amp; Conditions
              </a>
              <a
                href="/privacy-policy"
                className="hover:text-blue-600 transition"
                onClick={handleNavClick}
              >
                Privacy Policy
              </a>
              <a
                href="mailto:admin@Nasa nepal.com"
                className="hover:text-blue-600 transition"
                onClick={handleNavClick}
              >
                Contact Admin
              </a>
              <a
                href="https://Nasa nepal.com"
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1 rounded bg-blue-600 text-white hover:bg-blue-700 transition flex items-center"
                onClick={handleNavClick}
              >
                Go to Customer Portal
                <ExternalLinkIcon />
              </a>
              <a
                href="/login"
                className="px-3 py-1 rounded border border-blue-500 text-blue-600 bg-white hover:bg-blue-50 transition flex items-center"
                onClick={handleNavClick}
              >
                <UserIcon />
                Login
              </a>
            </nav>
          </>
        )}
      </div>
    </header>
  );
}
