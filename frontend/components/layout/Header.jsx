import React from "react";
import { FaShoppingCart, FaUser } from "react-icons/fa";
import Image from "next/image";
import SearchBar from "@/components/ui/SearchBar";
import { useRouter } from "next/navigation";

const Header = () => {
  const router = useRouter();

  return (
    <header className="w-full bg-white shadow-sm sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <div className="shrink-0">
            <Image
              src="/assets/Nasa Nepal.svg"
              alt="Nasa Nepal Logo"
              width={128}
              height={32}
              className="h-8 w-auto cursor-pointer"
              onClick={() => router.push("/")}
              priority
            />
          </div>

          {/* Search Bar */}
          <div className="flex-1 max-w-2xl mx-4">
            <SearchBar />
          </div>

          {/* Navigation Icons */}
          <div className="flex items-center space-x-4 sm:space-x-6">
            <div className="relative">
              <button
                onClick={() => router.push("/profile/wishlist")}
                className="p-1 rounded-full text-gray-700 hover:text-red-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 relative"
                aria-label="Wishlist"
              >
                <svg
                  className="w-6 h-6 fill-current"
                  viewBox="0 0 576 512"
                  aria-hidden="true"
                >
                  <path d="M462.3 62.6C407.5 15.9 326 24.3 275.7 76.2L256 96.5l-19.7-20.3C186.1 24.3 104.5 15.9 49.7 62.6c-62.8 53.6-66.1 149.8-9.9 207.9l193.5 199.8c12.5 12.9 32.8 12.9 45.3 0l193.5-199.8c56.3-58.1 53-154.3-9.8-207.9z"></path>
                </svg>
              </button>
            </div>

            <FaShoppingCart
              className="text-2xl text-gray-700 cursor-pointer hover:text-indigo-600 transition-colors"
              onClick={() => router.push("/profile/cart")}
            />

            <FaUser
              className="text-2xl text-gray-700 cursor-pointer hover:text-indigo-600 transition-colors"
              onClick={() => router.push("/profile/")}
            />
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
