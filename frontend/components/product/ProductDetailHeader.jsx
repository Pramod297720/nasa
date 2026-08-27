"use client";

import React, { useState, useEffect, useMemo } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  FaRegHeart,
  FaHeart,
  FaShoppingCart,
  FaSearch,
  FaUser,
  FaHome,
  FaBoxOpen,
  FaServicestack,
} from "react-icons/fa";
import SearchBar from "@/components/ui/SearchBar";
import AllCategoriesDropdown from "./AllCategoriesDropdown";
import wishlistService from "@/lib/services/wishlistService";
import cartService from "@/lib/services/cartService";
import { useAuth } from "@/contexts/AuthContext";

function NavItem({ label, active, onClick }) {
  return (
    <li
      className={`flex h-full shrink-0 items-center whitespace-nowrap border-b-2 px-3 text-xs uppercase tracking-wide cursor-pointer select-none sm:px-4 lg:px-5 lg:text-sm ${
        active
          ? "border-white bg-white/10 font-bold text-white"
          : "font-semibold text-white hover:text-[#eb3b13] hover:bg-[#e07a10]"
      }`}
      style={active ? {} : { borderColor: "transparent" }}
      tabIndex={0}
      onClick={onClick}
    >
      <span className="flex items-center gap-1">{label}</span>
    </li>
  );
}

// Cart count badge component
const CartBadge = ({ count }) => {
  if (!count) return null;
  return (
    <span className="absolute -top-2 -right-2 bg-[#eb3b13] text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
      {count > 9 ? "9+" : count}
    </span>
  );
};

export default function ProductDetailHeader({ productId, mobileBottomNavOnly = true }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user, openAuthModal, closeAuthModal, logout } = useAuth();

  // State
  const [showMobileSearch, setShowMobileSearch] = useState(false);
  const [activeTab, setActiveTab] = useState("");
  const loggedInUser = user || null;
  const loggedInUserId = loggedInUser?.id || loggedInUser?._id || null;
  const [showUserMenu, setShowUserMenu] = useState(false);

  // Close auth modal on login
  useEffect(() => {
    if (user) {
      closeAuthModal();
    }
  }, [user, closeAuthModal]);

  // Get wishlist data and calculate count from it
  const { data: wishlistData, refetch: refetchWishlist } = useQuery({
    queryKey: ["wishlist"],
    queryFn: () => wishlistService.getWishlist().then((data) => data),
    enabled: !!loggedInUser,
    refetchOnWindowFocus: true,
    staleTime: 1000 * 60, // 1 minute
  });

  const [localWishlistVersion, setLocalWishlistVersion] = useState(0);

  // Effect to handle wishlist update events
  useEffect(() => {
    const handleWishlistUpdate = () => {
      refetchWishlist();
      setLocalWishlistVersion((value) => value + 1);
    };

    window.addEventListener("wishlistUpdated", handleWishlistUpdate);

    return () => {
      window.removeEventListener("wishlistUpdated", handleWishlistUpdate);
    };
  }, [refetchWishlist]);

  // Close user menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (showUserMenu && !e.target.closest('[class*="user-menu"]')) {
        setShowUserMenu(false);
      }
    };

    if (showUserMenu) {
      document.addEventListener("click", handleClickOutside);
      return () => document.removeEventListener("click", handleClickOutside);
    }
  }, [showUserMenu]);

  const [localWishlist, setLocalWishlist] = useState({ products: [] });

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setLocalWishlist(
        loggedInUser ? { products: [] } : wishlistService.localGetWishlist(),
      );
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [loggedInUser, localWishlistVersion]);

  const wishlistItems = useMemo(
    () =>
      loggedInUser
        ? wishlistData?.products || []
        : localWishlist?.products || [],
    [loggedInUser, wishlistData?.products, localWishlist?.products],
  );

  const isInWishlist = useMemo(() => {
    if (!productId) return false;
    return wishlistItems.some(
      (item) => item?.id === productId || item?._id === productId,
    );
  }, [productId, wishlistItems]);

  const { data: headerCartItems = [], refetch: refetchHeaderCart } = useQuery({
    queryKey: ["cart"],
    queryFn: cartService.getCart,
    enabled: !!loggedInUser,
    select: (data) => (Array.isArray(data) ? data.filter((item) => item?.product) : []),
  });

  const cartItemCount = useMemo(
    () =>
      headerCartItems.reduce(
        (total, item) => total + Math.max(Number(item?.quantity) || 1, 1),
        0,
      ),
    [headerCartItems],
  );

  useEffect(() => {
    const handleCartUpdate = () => {
      queryClient.invalidateQueries({ queryKey: ["cart"] });
      if (loggedInUser) {
        refetchHeaderCart();
      }
    };

    window.addEventListener("cartUpdated", handleCartUpdate);
    return () => window.removeEventListener("cartUpdated", handleCartUpdate);
  }, [loggedInUser, queryClient, refetchHeaderCart]);

  // Handlers
  const goHome = () => {
    setActiveTab("home");
    router.push("/");
  };

  const goToProducts = () => {
    setActiveTab("products");
    const targetUrl = "/products?minRating=0&condition=all&sortField=createdAt&sortOrder=desc&page=1&size=12";
    
    // If already on products page, refresh to ensure filters reset
    if (window.location.pathname === "/products") {
      window.location.href = targetUrl;
    } else {
      router.push(targetUrl);
    }
  };

  const goToSecondHand = () => {
    setActiveTab("second-hand");
    const targetUrl = "/products?minRating=0&condition=second-hand&sortField=createdAt&sortOrder=desc&page=1&size=12";
    
    // If already on products page, refresh to ensure filters reset
    if (window.location.pathname === "/products") {
      window.location.href = targetUrl;
    } else {
      router.push(targetUrl);
    }
  };

  const goToServices = () => {
    setActiveTab("services");
    const targetUrl = "/services?minRating=0&sortField=createdAt&sortOrder=desc&page=1&size=12";
    
    // If already on services page, refresh to ensure filters reset
    if (window.location.pathname === "/services") {
      window.location.href = targetUrl;
    } else {
      router.push(targetUrl);
    }
  };

  const goToHelp = () => {
    setActiveTab("help");
    router.push("/help-support");
  };

  const goCart = () => router.push("/profile/cart");
  const goWishlist = () => router.push("/profile/wishlist");
  const goAccount = () => {
    if (loggedInUser) {
      setActiveTab("account");
      router.push("/profile");
      setShowUserMenu(false);
    } else {
      openAuthModal("login");
    }
  };

  const handleLogout = async () => {
    setShowUserMenu(false);
    await logout();
    router.push("/");
  };

  // Set initial active tab based on current path
  React.useEffect(() => {
    const path = window.location.pathname;
    if (path === "/") setActiveTab("home");
    else if (path.startsWith("/products")) {
      const searchParams = new URLSearchParams(window.location.search);
      if (searchParams.get("condition") === "second-hand") {
        setActiveTab("second-hand");
      } else {
        setActiveTab("products");
      }
    } else if (path.startsWith("/services")) setActiveTab("services");
    else if (path.startsWith("/profile/cart")) setActiveTab("cart");
    else if (path.startsWith("/profile")) setActiveTab("account");
    else if (path.startsWith("/help-support")) setActiveTab("help");
  }, []);

  // Handle cart click with auth check
  const handleCartClick = () => {
    if (!loggedInUser) {
      openAuthModal("login");
    } else {
      setActiveTab("cart");
      goCart();
    }
  };

  // Handle wishlist click with auth check
  const handleWishlistClick = () => {
    if (!loggedInUser) {
      openAuthModal("login");
    } else {
      goWishlist();
    }
  };

  return (
    <div className="w-full">
      {/* Main Header */}
      <div className="relative z-[70] flex min-h-16 items-center gap-4 bg-white px-4 py-3 shadow-sm sm:px-6 sm:py-4 md:px-8 md:gap-6 product-detail-header-main">
        {/* Logo */}
        <Image
          src="/assets/Nasa Nepal.svg"
          alt="Sales Nepal Logo"
          width={48}
          height={48}
          className="h-9 w-auto shrink-0 cursor-pointer sm:h-11 md:h-12"
          onClick={goHome}
        />

        {/* SearchBar Desktop */}
        <div className="hidden min-w-0 flex-1 justify-center md:flex product-detail-searchbar-desktop">
          <div className="product-detail-searchbar-row w-full max-w-md lg:max-w-xl xl:max-w-2xl">
            <SearchBar
              className="product-detail-searchbar-override"
              fullViewport={false}
              variant="productDetail"
            />
          </div>
        </div>

        {/* Right Side: Wishlist, Cart, User */}
        <div className={`${mobileBottomNavOnly ? "hidden md:flex" : "flex"} shrink-0 items-center gap-3 sm:gap-4 md:gap-5 lg:gap-6`}>
          {/* Wishlist - Only show when logged in */}
          {loggedInUser && (
            <div className="relative">
              <button
                onClick={handleWishlistClick}
                className="text-gray-700 hover:text-[#eb3b13] transition-colors"
                title="Wishlist"
              >
                {isInWishlist ? (
                  <FaHeart className="text-lg xs:text-xl sm:text-2xl text-[#eb3b13]" />
                ) : (
                  <FaRegHeart className="text-lg xs:text-xl sm:text-2xl" />
                )}
              </button>
            </div>
          )}

          {/* Cart - Only show when logged in */}
          {loggedInUser && (
            <div className="relative">
              <button
                onClick={handleCartClick}
                className="text-gray-700 hover:text-[#eb3b13] transition-colors"
                title="Cart"
              >
                <FaShoppingCart className="text-lg xs:text-xl sm:text-2xl" />
                {cartItemCount > 0 && <CartBadge count={cartItemCount} />}
              </button>
            </div>
          )}

          {/* User Account */}
          {loggedInUser ? (
            <div className="relative user-menu-container">
              <button
                onClick={() => setShowUserMenu(!showUserMenu)}
                className="flex items-center gap-2 cursor-pointer hover:text-[#eb3b13] transition user-menu-button"
              >
                <FaUser className="text-xl text-gray-700 sm:text-2xl" />
                <span className="hidden max-w-32 truncate text-sm font-semibold text-gray-700 xl:inline">
                  {loggedInUser?.name}
                </span>
              </button>

              {/* User Dropdown Menu */}
              {showUserMenu && (
                <div className="absolute right-0 z-[80] mt-2 w-48 rounded-lg border border-gray-200 bg-white shadow-xl user-menu-dropdown">
                  <div className="px-4 py-3 border-b border-gray-100">
                    <p className="text-sm font-semibold text-gray-900">
                      {loggedInUser?.name}
                    </p>
                  </div>
                  <button
                    onClick={goAccount}
                    className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2"
                  >
                    <FaUser className="text-sm" />
                    My Profile
                  </button>
                  <button
                    onClick={goCart}
                    className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2"
                  >
                    <FaShoppingCart className="text-sm" />
                    My Cart
                  </button>
                  <button
                    onClick={goWishlist}
                    className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2"
                  >
                    <FaHeart className="text-sm" />
                    My Wishlist
                  </button>
                  <div className="border-t border-gray-100">
                    <button
                      onClick={handleLogout}
                      className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 font-medium"
                    >
                      Logout
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2 sm:gap-3">
              <button
                onClick={() => openAuthModal("login")}
                className="px-3 py-1.5 text-sm font-medium text-gray-700 hover:text-[#eb3b13] transition"
              >
                Login
              </button>
              <button
                onClick={() => openAuthModal("register")}
                className="bg-[#eb8b13] text-white px-3 py-1.5 rounded text-sm font-medium hover:bg-[#e07a10] transition"
              >
                Sign Up
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Search Overlay */}
      {showMobileSearch && (
        <div className="fixed inset-0 z-50 bg-white md:hidden">
          <div className="p-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Search</h3>
              <button
                onClick={() => setShowMobileSearch(false)}
                className="p-2 hover:bg-gray-100 rounded"
              >
                <svg
                  className="w-5 h-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>
            <SearchBar className="w-full" autoFocus />
          </div>
        </div>
      )}

      {/* Navigation Bar */}
      <div className={`${mobileBottomNavOnly ? "hidden md:flex" : "flex"} relative z-[60] h-12 w-full items-stretch overflow-hidden bg-[#eb8b13] shadow-sm product-detail-navbar`}>
        <AllCategoriesDropdown
          showHamburger={true}
          bgColor="#223d7b"
          width={180}
          height={48}
        />
        <nav className="flex h-full min-w-0 flex-1 items-center overflow-x-auto overflow-y-hidden overscroll-x-contain product-detail-navbar-scroll">
          <ul className="flex h-full min-w-max items-center select-none">
            <NavItem
              label="HOME"
              active={activeTab === "home"}
              onClick={goHome}
            />
            <NavItem
              label="PRODUCTS"
              active={activeTab === "products"}
              onClick={goToProducts}
            />
            <NavItem
              label="SERVICES"
              active={activeTab === "services"}
              onClick={goToServices}
            />
            <NavItem
              label="SECOND HAND"
              active={activeTab === "second-hand"}
              onClick={goToSecondHand}
            />
            <NavItem
              label="HELP & SUPPORT"
              active={activeTab === "help"}
              onClick={goToHelp}
            />
          </ul>
        </nav>
        <div className="hidden xl:flex items-center h-full min-w-[188px] justify-end border-l border-white/20 bg-[#e07a10] px-5 contact-info">
          <div className="text-right">
            <span className="text-xs font-semibold text-white">
              CONTACT US 24/7
            </span>
            <div className="text-xs sm:text-sm font-bold text-white">
              +977 9805688009
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Bottom Navigation */}
      <div className="fixed bottom-0 left-0 right-0 z-50 border-t border-gray-200 bg-white text-gray-700 shadow-[0_-8px_20px_rgba(15,23,42,0.08)] md:hidden">
        <div className="flex h-16 items-stretch">
          <div
            className="flex min-w-0 flex-1 cursor-pointer flex-col items-center justify-center py-2"
            onClick={goHome}
          >
            <div className="relative">
              <FaHome
                className={`text-xl ${activeTab === "home" ? "text-[#eb3b13]" : ""}`}
              />
              {activeTab === "home" && (
                <div className="absolute -bottom-1 left-1/2 transform -translate-x-1/2 w-1 h-1 bg-[#eb3b13] rounded-full"></div>
              )}
            </div>
            <span className="mt-1 max-w-full truncate text-[11px]">Home</span>
          </div>

          <div
            className="flex min-w-0 flex-1 cursor-pointer flex-col items-center justify-center py-2"
            onClick={goToProducts}
          >
            <div className="relative">
              <FaBoxOpen
                className={`text-xl ${activeTab === "products" ? "text-[#eb3b13]" : ""}`}
              />
              {activeTab === "products" && (
                <div className="absolute -bottom-1 left-1/2 transform -translate-x-1/2 w-1 h-1 bg-[#eb3b13] rounded-full"></div>
              )}
            </div>
            <span className="mt-1 max-w-full truncate text-[11px]">Products</span>
          </div>

          <div className="-mt-6 flex min-w-0 flex-1 items-center justify-center">
            <button
              onClick={() => setShowMobileSearch(true)}
              className="flex h-14 w-14 items-center justify-center rounded-full bg-[#eb3b13] text-white shadow-lg"
              aria-label="Search"
            >
              <FaSearch className="text-xl" />
            </button>
          </div>

          <div
            className="flex min-w-0 flex-1 cursor-pointer flex-col items-center justify-center py-2"
            onClick={goToServices}
          >
            <div className="relative">
              <FaServicestack
                className={`text-xl ${activeTab === "services" ? "text-[#eb3b13]" : ""}`}
              />
              {activeTab === "services" && (
                <div className="absolute -bottom-1 left-1/2 transform -translate-x-1/2 w-1 h-1 bg-[#eb3b13] rounded-full"></div>
              )}
            </div>
            <span className="mt-1 max-w-full truncate text-[11px]">Services</span>
          </div>

          <div
            className="flex min-w-0 flex-1 cursor-pointer flex-col items-center justify-center py-2"
            onClick={handleCartClick}
          >
            <div className="relative">
              <FaShoppingCart
                className={`text-xl ${activeTab === "cart" ? "text-[#eb3b13]" : ""}`}
              />
              {loggedInUser && cartItemCount > 0 && (
                <CartBadge count={cartItemCount} />
              )}
              {activeTab === "cart" && (
                <div className="absolute -bottom-1 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-[#eb3b13]"></div>
              )}
            </div>
            <span className="mt-1 max-w-full truncate text-[11px]">Cart</span>
          </div>

          <div
            className="flex min-w-0 flex-1 cursor-pointer flex-col items-center justify-center py-2"
            onClick={goAccount}
          >
            <div className="relative">
              <FaUser
                className={`text-xl ${activeTab === "account" ? "text-[#eb3b13]" : ""}`}
              />
              {activeTab === "account" && (
                <div className="absolute -bottom-1 left-1/2 transform -translate-x-1/2 w-1 h-1 bg-[#eb3b13] rounded-full"></div>
              )}
            </div>
            <span className="mt-1 max-w-full truncate text-[11px]">
              {loggedInUser ? "Account" : "Login"}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
