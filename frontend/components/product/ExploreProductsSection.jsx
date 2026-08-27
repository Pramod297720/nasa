"use client";

import React, { useMemo } from "react";
import { useRouter } from "next/navigation";
import { useInfiniteQuery } from "@tanstack/react-query";
import productService from "@/lib/services/productService";
import ProductCard from "./ProductCard";
const PAGE_SIZE = 12;

const ExploreProductsSection = () => {
  const router = useRouter();

  // Infinite load using React Query
  const {
    data,
    isLoading: queryLoading,
    error: queryError,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: ["explore-products"],
    queryFn: async ({ pageParam = 1 }) => {
      const res = await productService.getProducts({
        page: pageParam,
        size: PAGE_SIZE,
        sortField: "createdAt",
        sortOrder: "desc",
        condition: "new",
      });
      return res;
    },
    getNextPageParam: (lastPage, allPages) => {
      const products = lastPage?.data?.products || [];
      return products.length === PAGE_SIZE ? allPages.length + 1 : undefined;
    },
  });

  const allProducts = useMemo(
    () =>
      (data?.pages || []).flatMap((page) =>
        (page?.data?.products || []).map((product) => ({
          ...product,
          thumbnailImage: product.thumbnailImage ||
            product.image || {
              url: product.image?.url || "/assets/default.png",
              altText: product.name,
            },
          offerPrice: product.offerPrice || product.price,
          rating: product.rating?.averageRating ?? product.rating ?? 0,
        })),
      ),
    [data],
  );

  const loadMore = () => {
    if (!isFetchingNextPage && hasNextPage) {
      fetchNextPage();
    }
  };

  if (queryLoading && (!data?.pages || data?.pages.length === 0)) {
    return (
      <section className="border-b border-slate-100 bg-white py-8">
        <div className="container mx-auto px-4 lg:px-8">
          <div className="mb-6 h-8 w-56 animate-pulse rounded bg-slate-200" />
          <div className="grid grid-cols-2 gap-2.5 sm:gap-3 md:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, index) => (
              <div key={index} className="h-[390px] animate-pulse rounded-xl border border-slate-200 bg-slate-50" />
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (queryError) {
    return (
      <div className="mx-4 my-8 rounded-xl border border-red-100 bg-red-50 py-10 text-center text-red-700">
        <p className="mb-4 font-semibold">We couldn&apos;t load new products.</p>
        <button
          onClick={() => window.location.reload()}
          className="rounded-lg bg-white px-4 py-2 font-medium text-blue-700 shadow-sm hover:bg-blue-50"
        >
          Try again
        </button>
      </div>
    );
  }

  return (
    <section className="border-b border-slate-100 bg-white py-7 sm:py-9">
      <div className="container mx-auto px-4 lg:px-8">
        <div className="mb-6 flex flex-col justify-between gap-4 sm:mb-7 sm:flex-row sm:items-end">
          <div className="relative">
            <p className="mb-1 text-xs font-bold uppercase tracking-[0.2em] text-amber-600">Fresh arrivals</p>
            <h2 className="pb-2 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl md:text-3xl">
              Explore New Products
            </h2>
            <div className="absolute bottom-0 left-0 h-1 w-16 rounded-full bg-gradient-to-r from-amber-500 to-orange-500"></div>
            <p className="mt-3 text-sm text-slate-600">Browse the newest products added to our marketplace.</p>
          </div>
          <div className="shrink-0">
            <button
              onClick={() => router.push("/products")}
              className="flex h-10 items-center gap-2 whitespace-nowrap rounded-lg bg-amber-600 px-5 text-sm font-bold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-amber-700 hover:shadow-md"
            >
              Explore All Products
              <span className="inline-block">
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 18 18"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M7 5l4 4-4 4"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 items-stretch gap-2.5 sm:gap-3 md:grid-cols-3 lg:grid-cols-4">
          {allProducts.map((product) => (
            <div key={product.id} className="flex items-stretch">
              <ProductCard product={product} smallCard={true} showBuyNow={true} />
            </div>
          ))}
        </div>

        {allProducts.length === 0 && !queryLoading && (
          <div className="rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 py-12 text-center">
            <p className="font-medium text-slate-700">
              No new products are available right now.
            </p>
          </div>
        )}

        {hasNextPage && allProducts.length > 0 && (
          <div className="mt-8 text-center">
            <button
              onClick={loadMore}
              disabled={isFetchingNextPage}
              className="min-w-44 rounded-lg bg-amber-600 px-6 py-2.5 font-semibold text-white shadow-sm transition-all hover:bg-amber-700 hover:shadow-md disabled:bg-slate-400"
            >
              {isFetchingNextPage ? (
                <div className="flex items-center gap-2">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  Loading...
                </div>
              ) : (
                "Load More Products"
              )}
            </button>
          </div>
        )}

        {!hasNextPage && allProducts.length > 0 && (
          <div className="mt-8 text-center">
            <p className="text-sm text-slate-500">
              You&apos;ve reached the end of our product collection.
            </p>
          </div>
        )}
      </div>
    </section>
  );
};

export default ExploreProductsSection;
