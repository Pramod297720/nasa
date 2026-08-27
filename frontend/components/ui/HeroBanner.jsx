"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import SearchBar from "./SearchBar";
import {
  FaShoppingCart,
  FaSignInAlt,
  FaUser,
  FaHeart,
  FaBoxOpen,
  FaRedoAlt,
} from "react-icons/fa";
import { useRouter } from "next/navigation";
import { Popover } from "antd";
import { useMediaQuery } from "react-responsive";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import cartService from "@/lib/services/cartService";
import { Store } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import bannerService from "@/lib/services/bannerService";

const getImageUrl = (imageUrl) =>
  imageUrl?.startsWith("http")
    ? imageUrl
    : `${process.env.NEXT_PUBLIC_API_BASE_URL?.replace("/api", "") || "http://localhost:8000"}${imageUrl}`;

// Cart count badge component
const CartBadge = ({ count }) => {
  if (!count) return null;
  return (
    <span className="absolute -top-2 -right-2 bg-[#eb3b13] text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
      {count > 9 ? "9+" : count}
    </span>
  );
};

const HeroBanner = () => {
  const { user, openAuthModal, closeAuthModal, logout } = useAuth();
  const queryClient = useQueryClient();
  const [loggedInUser, setLoggedInUser] = useState(null);

  // Sync user from AuthContext
  useEffect(() => {
    if (user) {
      setLoggedInUser(user);
      closeAuthModal();
    } else {
      setLoggedInUser(null);
    }
  }, [user, closeAuthModal]);

  const { data: heroCartItems = [], refetch: refetchHeroCart } = useQuery({
    queryKey: ["cart"],
    queryFn: cartService.getCart,
    enabled: !!loggedInUser,
    select: (data) => (Array.isArray(data) ? data.filter((item) => item?.product) : []),
  });

  const cartItemCount = useMemo(
    () =>
      heroCartItems.reduce(
        (total, item) => total + Math.max(Number(item?.quantity) || 1, 1),
        0,
      ),
    [heroCartItems],
  );

  useEffect(() => {
    const handleCartUpdate = () => {
      queryClient.invalidateQueries({ queryKey: ["cart"] });
      if (loggedInUser) {
        refetchHeroCart();
      }
    };

    window.addEventListener("cartUpdated", handleCartUpdate);
    return () => window.removeEventListener("cartUpdated", handleCartUpdate);
  }, [loggedInUser, queryClient, refetchHeroCart]);

  const router = useRouter();
  const isMobile = useMediaQuery({ maxWidth: 767 });

  const [currentSlide, setCurrentSlide] = useState(0);
  const viewedBannerIds = useRef(new Set());
  const sectionRef = useRef(null);
  const [isPageVisible, setIsPageVisible] = useState(true);
  const [isHeroVisible, setIsHeroVisible] = useState(true);
  const [loadedImages, setLoadedImages] = useState(() => new Set());

  // Fetch banners
  const { data: banners = [] } = useQuery({
    queryKey: ["home-banners"],
    queryFn: bannerService.getBanners,
    staleTime: 1000 * 60 * 30, // Keep banner data fresh for 30 minutes.
    gcTime: 1000 * 60 * 60, // Retain it in memory for one hour.
    refetchOnWindowFocus: false,
    refetchOnMount: false,
  });

  const autoplayEnabled = banners[0]?.autoplayEnabled ?? true;
  const autoplayDelay = banners[0]?.autoplayDelay ?? 5000;

  useEffect(() => {
    const handleVisibilityChange = () => setIsPageVisible(!document.hidden);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    handleVisibilityChange();
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, []);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => setIsHeroVisible(entry.isIntersecting),
      { threshold: 0.5 },
    );
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  // Autoplay
  useEffect(() => {
    if (!autoplayEnabled || !isPageVisible || !isHeroVisible || banners.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % banners.length);
    }, autoplayDelay);
    return () => clearInterval(interval);
  }, [autoplayDelay, autoplayEnabled, banners.length, isHeroVisible, isPageVisible]);

  // Handle banner click (view/click tracking)
  const handleBannerClick = (banner) => {
    if (banner.id) {
      bannerService.incrementClickCount(banner.id).catch(console.error);
    }
    if (banner.buttonLink) {
      router.push(banner.buttonLink);
    }
  };

  // Track banner views
  useEffect(() => {
    const bannerId = banners[currentSlide]?.id;
    if (isPageVisible && isHeroVisible && bannerId && !viewedBannerIds.current.has(bannerId)) {
      viewedBannerIds.current.add(bannerId);
      bannerService.incrementViewCount(bannerId).catch(console.error);
    }
  }, [currentSlide, banners, isHeroVisible, isPageVisible]);

  return (
    <section ref={sectionRef} className="relative w-full h-[35vh] sm:h-[40vh] lg:h-[45vh] max-h-[450px] min-h-[250px] flex flex-col justify-between overflow-hidden group">
      {/* Background Slider */}
      <div className="absolute inset-0 w-full h-full">
        {banners.length > 0 ? (
          banners.map((banner, index) => {
            const isActive = index === currentSlide;
            const nextSlide = (currentSlide + 1) % banners.length;
            const shouldLoad = isActive || index === nextSlide;
            if (!shouldLoad) return null;
            const desktopImageUrl = getImageUrl(banner.desktopImage);
            const mobileImageUrl = banner.mobileImage
              ? getImageUrl(banner.mobileImage)
              : desktopImageUrl;
            const imageKey = `${banner.id || index}-${isMobile ? "mobile" : "desktop"}`;
            const isImageLoaded = loadedImages.has(imageKey);
            
            return (
              <div 
                key={banner.id || index} 
                className={`absolute inset-0 w-full h-full overflow-hidden bg-slate-200 transition-all duration-1000 ease-in-out cursor-pointer ${isActive ? 'opacity-100 z-0 scale-100' : 'opacity-0 -z-10 scale-105'}`}
                onClick={() => handleBannerClick(banner)}
              >
                {!isImageLoaded && <div className="absolute inset-0 animate-pulse bg-slate-300" />}
                <picture>
                  <source media="(max-width: 767px)" srcSet={mobileImageUrl} />
                  <img
                    src={desktopImageUrl}
                    alt={banner.title || "Sales Nepal Hero Banner"}
                    fetchPriority={isActive && index === 0 ? "high" : "auto"}
                    loading="eager"
                    decoding="async"
                    onLoad={() => setLoadedImages((previous) => new Set(previous).add(imageKey))}
                    className={`absolute inset-0 h-full w-full object-cover transition-all duration-700 ${isImageLoaded ? "scale-100 blur-0" : "scale-105 blur-sm"}`}
                    style={{ objectPosition: "center" }}
                  />
                </picture>
                <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/20 to-black/60" />
              </div>
            );
          })
        ) : (
          <div className="absolute inset-0 w-full h-full">
            <img
              src="/assets/hero.webp"
              alt="Sales Nepal Hero Banner"
              fetchPriority="high"
              loading="eager"
              decoding="async"
              className="absolute inset-0 w-full h-full object-cover"
              style={{ objectPosition: "center" }}
            />
            <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/20 to-black/60" />
          </div>
        )}
      </div>

      {/* Slide Indicators */}
      {banners.length > 1 && (
        <div className="absolute bottom-4 left-0 right-0 z-20 flex justify-center gap-2">
          {banners.map((_, index) => (
            <button
              key={index}
              onClick={() => setCurrentSlide(index)}
              className={`w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full transition-all duration-300 ${
                index === currentSlide ? "bg-[#eb3b13] scale-125" : "bg-white/50 hover:bg-white/80"
              }`}
              aria-label={`Go to slide ${index + 1}`}
            />
          ))}
        </div>
      )}

      {/* Header Overlay */}
      <div className="relative z-10 flex items-center justify-between px-3 xs:px-4 sm:px-6 lg:px-8 pt-3 xs:pt-4 sm:pt-6 w-full pointer-events-auto">
        {/* Logo */}
        <div className="shrink-0">
          <img
            src="/assets/Nasa Nepal.svg"
            alt="Sales Nepal Logo"
            loading="eager"
            fetchPriority="high"
            decoding="async"
            width="auto"
            height="80"
            className="h-8 xs:h-10 sm:h-14 md:h-16 lg:h-20 w-auto"
          />
        </div>

        {/* Desktop Search Bar - Hidden on mobile */}
        {!isMobile && (
          <div className="flex-1 max-w-xl lg:max-w-2xl mx-4 sm:mx-6 lg:mx-8 hidden sm:block">
            <SearchBar />
          </div>
        )}

        {/* Icons */}
        <div className="flex items-center gap-2 xs:gap-3 sm:gap-4 text-base xs:text-lg sm:text-xl lg:text-2xl text-white/80">
          {loggedInUser && (
            <>
              <button
                onClick={() => router.push("/profile/cart")}
                className="p-1 relative"
                aria-label="Cart"
              >
                <FaShoppingCart
                  className="w-6 h-6 xs:w-5 xs:h-5"
                  title="Cart"
                />
                <CartBadge count={cartItemCount} />
              </button>
              <button
                onClick={() => router.push("/profile/wishlist")}
                className="p-1 relative"
                aria-label="Wishlist"
              >
                <FaHeart className="w-6 h-6 xs:w-5 xs:h-5" />
              </button>
            </>
          )}
          {loggedInUser ? (
            <Popover
              placement="bottomRight"
              trigger="click"
              styles={{
                content: {
                  background: "white",
                  padding: "8px 0",
                  borderRadius: "8px",
                  boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
                },
              }}
              content={
                <div className="flex flex-col w-40">
                  <button
                    onClick={() => router.push("/profile")}
                    className="px-4 py-2 text-left hover:bg-gray-100 text-gray-800"
                  >
                    Profile
                  </button>
                  <button
                    onClick={async () => {
                      await logout();
                      setLoggedInUser(null);
                      router.push("/");
                    }}
                    className="px-4 py-2 text-left hover:bg-gray-100 text-red-600"
                  >
                    Logout
                  </button>
                </div>
              }
            >
              <button className="flex items-center gap-1 p-1">
                <FaUser className="w-4 h-4 xs:w-5 xs:h-5" />
                <span className="text-xs xs:text-sm hidden sm:inline">
                  {loggedInUser?.name?.split(" ")[0]}
                </span>
              </button>
            </Popover>
          ) : (
            <>
              <a
                href="https://vendor.Nasa nepal.com"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 px-2.5 py-1.5 text-sm font-medium text-white bg-orange-500 hover:bg-orange-600 rounded-lg transition-all duration-200 hover:shadow border border-orange-400 hover:scale-105 whitespace-nowrap"
              >
                <Store className="w-4 h-4" />
                <span>Vendor</span>
              </a>

              <button
                className="flex items-center gap-1.5 px-2.5 py-1.5 text-sm font-medium text-white bg-emerald-500 hover:bg-emerald-600 rounded-lg transition-all duration-200 hover:shadow border border-emerald-400 hover:scale-105 focus:outline-none focus:ring-1 focus:ring-emerald-300 focus:ring-offset-1 whitespace-nowrap"
                onClick={() => openAuthModal("login")}
              >
                <FaSignInAlt className="w-4 h-4" />
                <span>Customer</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Mobile search */}
      <div className="relative z-20 mt-3 px-3 xs:px-4 md:hidden">
        <div className="mx-auto max-w-xl rounded-2xl border border-white/40 bg-white/95 p-1.5 shadow-[0_8px_24px_rgba(15,23,42,0.22)] backdrop-blur-md">
          <SearchBar className="[&_input]:h-11 [&_input]:border-0 [&_input]:bg-white [&_input]:text-sm [&_input]:shadow-none" />
        </div>
      </div>

      {/* Hero Content */}
      <div className="relative z-10 flex flex-col items-start justify-center h-full px-3 xs:px-4 sm:px-6 md:px-12 lg:px-16 xl:px-24 pb-8 sm:pb-12 md:pb-16 pointer-events-none">
        <div className="pointer-events-auto w-full animate-fade-in-up transition-all duration-500 flex flex-col md:flex-row md:items-center md:justify-between gap-4 md:gap-8" key={currentSlide}>
          
          {/* Text Container */}
          <div className="flex-1 w-full max-w-3xl">
            <h1 className="text-lg xs:text-xl sm:text-2xl md:text-3xl lg:text-4xl xl:text-5xl font-bold text-white drop-shadow-lg mb-1 xs:mb-2 w-full">
              {banners.length > 0 ? banners[currentSlide]?.title : "From Products to Services"}
            </h1>
            
            {(banners.length > 0 ? banners[currentSlide]?.subtitle : true) && (
              <h2 className="text-xs xs:text-sm sm:text-base md:text-lg lg:text-xl font-medium text-white drop-shadow w-full">
                {banners.length > 0 ? banners[currentSlide]?.subtitle : "E-Sales Nepal Delivers All."}
              </h2>
            )}
          </div>

          {/* Button Container */}
          <div className="w-full md:w-auto shrink-0 mt-2 xs:mt-3 sm:mt-4 md:mt-0 flex flex-col sm:flex-row justify-start md:justify-end">
            <div className="flex flex-row flex-wrap md:flex-nowrap justify-start md:justify-end items-stretch h-auto gap-1.5 xs:gap-2 sm:gap-3 w-full md:w-auto">
              <button
                className="bg-[#eb3b13] hover:bg-[#d1340f] text-white text-xs xs:text-sm font-bold rounded-md sm:rounded-lg flex-1 md:flex-none flex items-center justify-center gap-1.5 px-3 py-2 sm:px-4 sm:py-2.5 transition-all duration-200 hover:shadow-lg transform hover:scale-105 whitespace-nowrap"
                onClick={() => router.push("/products")}
              >
                <FaBoxOpen className="w-3 h-3 xs:w-4 xs:h-4" />
                <span>Shop Now</span>
              </button>

              <button
                className="bg-[#22c55e] hover:bg-[#16a34a] text-white text-xs xs:text-sm font-bold rounded-md sm:rounded-lg flex-1 md:flex-none flex items-center justify-center gap-1.5 px-3 py-2 sm:px-4 sm:py-2.5 transition-all duration-200 hover:shadow-lg transform hover:scale-105 whitespace-nowrap"
                onClick={() => router.push("/second-hand-products")}
              >
                <FaRedoAlt className="w-3 h-3 xs:w-4 xs:h-4" />
                <span>2nd Hand</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroBanner;
