"use client";

import React, { useState, useMemo, useCallback, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import {
  Heart,
  ChevronLeft,
  ChevronRight,
  Filter,
  X,
  Search,
} from "lucide-react";
import wishlistService from "@/lib/services/wishlistService";
import categoryService from "@/lib/services/categoryService";
import ProductDetailHeader from "@/components/product/ProductDetailHeader";
import Footer from "@/components/layout/Footer";
import ProductCard from "@/components/product/ProductCard";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ProductGridSkeleton } from "@/components/ui/LoadingSkeleton";

const debounce = (func, delay) => {
  let timeoutId;
  return (...args) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => func(...args), delay);
  };
};

export default function WishlistPage() {
  const router = useRouter();
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState({
    category: "",
    minPrice: 0,
    maxPrice: 100000,
    search: "",
    sort: "newest",
  });
  const [showFilters, setShowFilters] = useState(false);
  const productsPerPage = 12;
  const limit = productsPerPage;

  const { data: categories = [] } = useQuery({
    queryKey: ["wishlist-filter-categories"],
    queryFn: async () => {
      const response = await categoryService.getCategories({
        page: 1,
        size: 100,
        status: "active",
        sortField: "listingOrder",
        sortOrder: "asc",
      });
      return response?.data || [];
    },
    staleTime: 5 * 60 * 1000,
  });

  const {
    data: wishlistData = { products: [], total: 0, totalPages: 1 },
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ["wishlist", { page, limit, ...filters }],
    queryFn: async () => {
      try {
        const data = await wishlistService.getWishlist({
          page,
          limit,
          filters: {
            category: filters.category,
            minPrice: filters.minPrice,
            maxPrice: filters.maxPrice,
            search: filters.search,
            sort: filters.sort,
          },
        });

        return {
          products: data.products || [],
          total: data.total || 0,
          totalPages: data.totalPages || 1,
          currentPage: data.currentPage || page,
        };
      } catch (err) {
        console.error("Error fetching wishlist:", err);
        return {
          products: [],
          total: 0,
          totalPages: 1,
          currentPage: page,
        };
      }
    },
    keepPreviousData: true,
  });

  const products = useMemo(() => {
    return Array.isArray(wishlistData.products) ? wishlistData.products : [];
  }, [wishlistData.products]);

  const { total: totalItems, totalPages: totalPagesCount } = useMemo(() => {
    return {
      total: wishlistData.total || 0,
      totalPages: wishlistData.totalPages || 1,
    };
  }, [wishlistData.total, wishlistData.totalPages]);

  const hasNextPage = page < totalPagesCount;
  const hasPrevPage = page > 1;
  const startIndex = (page - 1) * limit;
  const endIndex = Math.min(startIndex + limit, totalItems);

  const debouncedSearch = useCallback(
    debounce((value) => {
      setFilters((prev) => ({
        ...prev,
        search: value,
      }));
      setPage(1);
    }, 500),
    [],
  );

  const handleSearchChange = (e) => {
    const value = e.target.value;
    setFilters((prev) => ({
      ...prev,
      search: value,
    }));
    setPage(1);
  };

  const handleFilterChange = (key, value) => {
    if (key === "search") {
      debouncedSearch(value);
      return;
    }
    setFilters((prev) => ({
      ...prev,
      [key]: value,
    }));
    setPage(1);
  };

  const resetFilters = () => {
    setFilters({
      category: "",
      minPrice: 0,
      maxPrice: 100000,
      search: "",
      sort: "newest",
    });
    setPage(1);
  };

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= totalPagesCount) {
      setPage(newPage);
      window.scrollTo(0, 0);
    }
  };

  useEffect(() => {
    if (page > 1) {
      window.scrollTo(0, 0);
    }
  }, [page]);

  const handleRemoveFromWishlist = async (productId) => {
    try {
      await wishlistService.removeFromWishlist(productId);
      toast.success("Removed from wishlist");
      refetch();
    } catch (error) {
      toast.error("Failed to remove from wishlist");
    }
  };

  const getProductImage = (product) =>
    product?.thumbnailImage?.url ||
    product?.images?.[0]?.url ||
    product?.images?.[0] ||
    product?.medias?.[0]?.url ||
    product?.defaultVariant?.medias?.[0]?.url ||
    "/assets/default.png";

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <ProductDetailHeader />
      <div className="flex-grow px-4 py-8 max-w-7xl mx-auto w-full">
        {/* Header Section */}
        <div className="bg-white rounded-2xl shadow-sm p-6 mb-6 border border-gray-100">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 mb-1 flex items-center gap-2">
                <Heart className="w-6 h-6 text-red-500 fill-red-500" />
                My Wishlist
              </h1>
              <p className="text-sm text-slate-500">Your saved products</p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="relative w-full sm:w-72">
                <input
                  placeholder="Search your wishlist..."
                  value={filters.search}
                  onChange={handleSearchChange}
                  className="w-full rounded-full border border-slate-300 bg-white py-2.5 pl-10 pr-10 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-amber-500 focus:ring-4 focus:ring-amber-100"
                />
                <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                {filters.search && (
                  <button
                    onClick={() => handleFilterChange("search", "")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors bg-gray-200 rounded-full p-1"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>

              <select
                value={filters.sort}
                onChange={(e) => handleFilterChange("sort", e.target.value)}
                className="px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-sm text-gray-700 cursor-pointer appearance-none outline-none"
                style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%236B7280'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M19 9l-7 7-7-7'%3E%3C/path%3E%3C/svg%3E")`, backgroundPosition: `right 0.75rem center`, backgroundRepeat: `no-repeat`, backgroundSize: `1em 1em`, paddingRight: `2.5rem` }}
              >
                <option value="newest">Newest First</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="name_asc">Name: A to Z</option>
                <option value="name_desc">Name: Z to A</option>
              </select>

              <Button
                variant={showFilters ? "default" : "outline"}
                onClick={() => setShowFilters(!showFilters)}
                className={`rounded-full px-5 py-2.5 h-auto text-sm font-medium transition-all ${showFilters ? "bg-blue-600 text-white shadow-md" : "bg-white border-gray-200 text-gray-700 hover:bg-gray-50"}`}
              >
                <Filter className="h-4 w-4 mr-2" />
                Filters
              </Button>

              {products.length > 0 && (
                <Button
                  variant="ghost"
                  onClick={async () => {
                    if (
                      window.confirm(
                        "Are you sure you want to clear your wishlist?",
                      )
                    ) {
                      await wishlistService.clearWishlist();
                      refetch();
                    }
                  }}
                  className="text-red-500 hover:text-red-600 hover:bg-red-50 rounded-full px-4 ml-auto lg:ml-0"
                >
                  Clear All
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Filters Panel */}
        {showFilters && (
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 mb-6 animate-in slide-in-from-top-2 duration-200">
            <div className="flex justify-between items-center mb-5 pb-3 border-b border-gray-100">
              <h3 className="font-semibold text-gray-800">Advanced Filters</h3>
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-500 hidden sm:inline mr-2">
                  {products.length} items on this page
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={resetFilters}
                  className="text-sm text-gray-500 hover:text-gray-700"
                >
                  Reset All
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowFilters(false)}
                  className="text-sm text-gray-500 hover:text-gray-700"
                >
                  <X className="h-4 w-4 mr-1" /> Close
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-3">
                  Price Range (Rs.)
                </label>
                <div className="flex items-center gap-3">
                  <div className="relative flex-1">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">Rs.</span>
                    <input
                      type="number"
                      placeholder="Min"
                      value={filters.minPrice}
                      onChange={(e) =>
                        handleFilterChange(
                          "minPrice",
                          Math.min(
                            Number(e.target.value),
                            filters.maxPrice - 1000,
                          ),
                        )
                      }
                      className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-sm"
                      min={0}
                      max={filters.maxPrice - 1000}
                    />
                  </div>
                  <span className="text-gray-400 font-medium">to</span>
                  <div className="relative flex-1">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">Rs.</span>
                    <input
                      type="number"
                      placeholder="Max"
                      value={filters.maxPrice}
                      onChange={(e) =>
                        handleFilterChange(
                          "maxPrice",
                          Math.max(
                            Number(e.target.value),
                            filters.minPrice + 1000,
                          ),
                        )
                      }
                      className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-sm"
                      min={filters.minPrice + 1000}
                      max={100000}
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-3">
                  Category
                </label>
                <select
                  value={filters.category}
                  onChange={(e) =>
                    handleFilterChange("category", e.target.value)
                  }
                  className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white text-sm outline-none appearance-none cursor-pointer"
                  style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%236B7280'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M19 9l-7 7-7-7'%3E%3C/path%3E%3C/svg%3E")`, backgroundPosition: `right 0.75rem center`, backgroundRepeat: `no-repeat`, backgroundSize: `1em 1em`, paddingRight: `2.5rem` }}
                >
                  <option value="">All Categories</option>
                  {categories.map((category) => (
                    <option key={category.id || category._id} value={category.id || category._id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        )}

        {/* Content Area */}
        {error ? (
          <div className="py-16 text-center bg-white rounded-2xl shadow-sm border border-gray-100">
            <div className="text-red-500 text-lg mb-4 font-medium">
              Error loading wishlist: {error.message}
            </div>
            <Button onClick={() => refetch()} className="bg-red-50 text-red-600 hover:bg-red-100 hover:text-red-700 border-0">
              Try Again
            </Button>
          </div>
        ) : isLoading && page === 1 ? (
          <ProductGridSkeleton count={12} />
        ) : !products || products.length === 0 ? (
          <div className="py-20 flex flex-col items-center justify-center bg-white rounded-2xl shadow-sm border border-gray-100">
            <div className="w-24 h-24 bg-gray-50 rounded-full flex items-center justify-center mb-6">
              <Heart className="w-12 h-12 text-gray-300" />
            </div>
            <h2 className="text-2xl font-bold text-gray-800 mb-2">
              {Object.values(filters).some(Boolean)
                ? "No matches found"
                : "Your wishlist is empty"}
            </h2>
            <p className="text-gray-500 mb-8 max-w-md text-center">
              {Object.values(filters).some(Boolean)
                ? "Try adjusting your filters or search terms to find what you're looking for."
                : "Looks like you haven't added anything to your wishlist yet. Explore our products and save your favorites!"}
            </p>
            {Object.values(filters).some(Boolean) ? (
              <Button variant="outline" onClick={resetFilters} className="rounded-full px-6">
                Clear all filters
              </Button>
            ) : (
              <Button
                onClick={() => router.push("/products")}
                className="bg-blue-600 hover:bg-blue-700 text-white rounded-full px-8 py-2.5 h-auto font-medium text-base shadow-md shadow-blue-500/20"
              >
                Explore Products
              </Button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-4 md:gap-5">
            {products.map((product) => {
              const productId = product.id || product._id;
              const imageUrl = getProductImage(product);
              return (
                <div key={productId} className="relative group">
                  <div className="absolute top-2 right-2 z-10">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 rounded-full bg-white backdrop-blur-md text-red-500 hover:bg-red-50 hover:text-red-600 transition-all shadow-sm border border-gray-100 opacity-0 group-hover:opacity-100 translate-y-1 group-hover:translate-y-0"
                      title="Remove from wishlist"
                      onClick={async (e) => {
                        e.stopPropagation();
                        try {
                          await wishlistService.removeFromWishlist(productId);
                          toast.success("Removed from wishlist");
                          refetch();
                        } catch (error) {
                          console.error("Failed to update wishlist:", error);
                          toast.error("Failed to update wishlist");
                        }
                      }}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                  <div className="h-full w-full">
                    <ProductCard
                      product={{
                        ...product,
                        id: productId,
                        thumbnailImage: product.thumbnailImage || {
                          url: imageUrl,
                          altText: product.name,
                        },
                      }}
                      className="h-full"
                      hideAddToCart={false}
                      hideWishlistButton={true}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {totalPagesCount > 1 && totalItems > 0 && (
          <div className="mt-10 bg-white rounded-2xl shadow-sm border border-gray-100 p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
            <span className="text-sm text-gray-600 font-medium">
              Showing {startIndex + 1}-{Math.min(endIndex, totalItems)} of {""}
              {totalItems} items
            </span>
            <div className="flex items-center gap-1.5">
              <Button
                variant="outline"
                size="sm"
                onClick={() => handlePageChange(Math.max(1, page - 1))}
                disabled={!hasPrevPage || isLoading}
                className={cn(
                  "px-3 py-1.5 h-auto rounded-lg font-medium",
                  !hasPrevPage && "opacity-50 cursor-not-allowed",
                )}
              >
                <ChevronLeft className="h-4 w-4 mr-1" /> Prev
              </Button>

              <div className="flex items-center gap-1 hidden sm:flex">
                {Array.from(
                  { length: Math.min(5, totalPagesCount) },
                  (_, i) => {
                    let pageNum;
                    if (page <= 3) {
                      pageNum = i + 1;
                    } else if (page >= totalPagesCount - 2) {
                      pageNum = totalPagesCount - 4 + i;
                    } else {
                      pageNum = page - 2 + i;
                    }

                    if (pageNum > totalPagesCount || pageNum < 1) return null;

                    return (
                      <Button
                        key={pageNum}
                        variant={page === pageNum ? "default" : "ghost"}
                        size="sm"
                        className={cn(
                          "w-9 h-9 p-0 rounded-lg font-medium transition-all",
                          page === pageNum ? "bg-blue-600 text-white shadow-md shadow-blue-500/20" : "text-gray-600 hover:bg-gray-100",
                        )}
                        onClick={() => handlePageChange(pageNum)}
                        disabled={isLoading}
                      >
                        {pageNum}
                      </Button>
                    );
                  },
                )}

                {totalPagesCount > 5 && page < totalPagesCount - 2 && (
                  <span className="px-2 text-gray-400">...</span>
                )}

                {totalPagesCount > 5 && page < totalPagesCount - 2 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="w-9 h-9 p-0 rounded-lg font-medium text-gray-600 hover:bg-gray-100 transition-all"
                    onClick={() => handlePageChange(totalPagesCount)}
                    disabled={isLoading}
                  >
                    {totalPagesCount}
                  </Button>
                )}
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  handlePageChange(Math.min(totalPagesCount, page + 1))
                }
                disabled={!hasNextPage || isLoading}
                className={cn(
                  "px-3 py-1.5 h-auto rounded-lg font-medium",
                  !hasNextPage && "opacity-50 cursor-not-allowed",
                )}
              >
                Next <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            </div>
          </div>
        )}
      </div>
      <Footer />
    </div>
  );
}
