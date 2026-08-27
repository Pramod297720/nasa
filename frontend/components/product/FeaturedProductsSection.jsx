'use client';

import React, { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import ProductCard from "./ProductCard";
import productService from '@/lib/services/productService';
import { FaChevronLeft, FaChevronRight } from "react-icons/fa";

const FeaturedProductsSection = () => {
  const {
    data: products,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ["featured-products"],
    queryFn: async () => {
      const res = await productService.getProducts({
        page: 1,
        size: 10, // Fetch 10 products for the slider
        sortField: "createdAt",
        sortOrder: "desc",
        isFeatured: true,
      });
      return res.data.products;
    },
    retry: false,
  });

  const scrollContainerRef = useRef(null);
  const [isPaused, setIsPaused] = useState(false);

  const scroll = (direction) => {
    const container = scrollContainerRef.current;
    if (!container) return;

    const firstCard = container.firstElementChild;
    const gap = Number.parseFloat(window.getComputedStyle(container).columnGap) || 0;
    const step = (firstCard?.getBoundingClientRect().width || 260) + gap;
    const isAtEnd = container.scrollLeft + container.clientWidth >= container.scrollWidth - step / 2;
    const isAtStart = container.scrollLeft <= step / 2;

    if (direction === "right" && isAtEnd) {
      container.scrollTo({ left: 0, behavior: "smooth" });
    } else if (direction === "left" && isAtStart) {
      container.scrollTo({ left: container.scrollWidth, behavior: "smooth" });
    } else {
      container.scrollBy({ left: direction === "left" ? -step : step, behavior: "smooth" });
    }
  };

  useEffect(() => {
    if (isPaused || !products?.length) return undefined;

    const intervalId = window.setInterval(() => scroll("right"), 4500);
    return () => window.clearInterval(intervalId);
  }, [isPaused, products?.length]);

  return (
    <section className="overflow-hidden border-b border-slate-100 bg-gradient-to-b from-white to-slate-50 py-6 sm:py-8">
      <div className="container mx-auto px-4 lg:px-8">
        <div className="mb-5 flex flex-col justify-between gap-4 sm:mb-6 sm:flex-row sm:items-end">
          <div className="relative">
            <p className="mb-1 text-xs font-bold uppercase tracking-[0.2em] text-orange-600">Handpicked for you</p>
            <h2 className="pb-2 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl md:text-3xl">
              Featured Products
            </h2>
            <div className="absolute bottom-0 left-0 h-1 w-16 rounded-full bg-gradient-to-r from-orange-500 to-red-500"></div>
            <p className="mt-3 text-sm text-slate-600">Discover popular products selected from our latest collection.</p>
          </div>
        </div>
        <div
          className="relative"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          onFocusCapture={() => setIsPaused(true)}
          onBlurCapture={() => setIsPaused(false)}
        >
          <style jsx>{`
            .hide-scroll::-webkit-scrollbar {
              display: none;
            }
            .hide-scroll {
              -ms-overflow-style: none;  /* IE and Edge */
              scrollbar-width: none;  /* Firefox */
              scroll-behavior: smooth;
            }
          `}</style>
          
          <button 
            onClick={() => scroll('left')}
            className="absolute -left-2 top-1/2 z-20 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-xl transition-all duration-300 hover:scale-110 hover:border-orange-300 hover:text-orange-600 sm:-left-4 sm:flex"
            aria-label="Scroll left"
          >
            <FaChevronLeft className="w-4 h-4 sm:w-5 sm:h-5 text-gray-700" />
          </button>

          <div 
            ref={scrollContainerRef}
            className="hide-scroll flex snap-x snap-mandatory flex-row gap-2.5 overflow-x-auto px-1 py-3 sm:gap-3"
          >
            {isLoading ? (
              Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="h-96 w-[calc((100%_-_0.625rem)/2)] flex-none animate-pulse rounded-xl border border-slate-200 bg-white shadow-sm sm:h-80 sm:w-[calc((100%_-_0.75rem)/2)] md:w-[calc((100%_-_1.5rem)/3)] lg:w-[calc((100%_-_2.25rem)/4)]" />
              ))
            ) : isError ? (
              <p className="w-full rounded-xl border border-red-100 bg-red-50 p-6 text-center text-red-700">
                Error loading products: {error?.message}
              </p>
            ) : (
              products?.map((product) => {
                const mappedProduct = {
                  ...product,
                  thumbnailImage: product.thumbnailImage || product.image || {
                    url: product.image?.url || "/assets/default.png",
                    altText: product.name,
                  },
                  price: Number(product.price) || 0,
                  offerPrice: product.offerPrice ? Number(product.offerPrice) : (product.price ? Number(product.price) : 0),
                  rating: product.rating?.averageRating ?? product.rating ?? 0,
                };
                return (
                  <div
                    key={product.id}
                    className="flex w-[calc((100%_-_0.625rem)/2)] flex-none items-stretch self-stretch snap-start sm:w-[calc((100%_-_0.75rem)/2)] md:w-[calc((100%_-_1.5rem)/3)] lg:w-[calc((100%_-_2.25rem)/4)]"
                  >
                    <ProductCard product={mappedProduct} smallCard={true} showBuyNow={true} />
                  </div>
                );
              })
            )}
          </div>

          <button 
            onClick={() => scroll('right')}
            className="absolute -right-2 top-1/2 z-20 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-xl transition-all duration-300 hover:scale-110 hover:border-orange-300 hover:text-orange-600 sm:-right-4 sm:flex"
            aria-label="Scroll right"
          >
            <FaChevronRight className="w-4 h-4 sm:w-5 sm:h-5 text-gray-700" />
          </button>
        </div>
      </div>
    </section>
  );
};

export default FeaturedProductsSection;
