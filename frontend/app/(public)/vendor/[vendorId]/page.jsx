"use client";

import React, { useState, useMemo, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import Input from "@/components/ui/Input";
import {
  Search,
  Star,
  ChevronLeft,
  ChevronRight,
  User,
  Loader2,
  UserPlus,
  UserCheck,
  Home,
} from "lucide-react";
import ProductDetailHeader from "@/components/product/ProductDetailHeader";
import ProductCard from "@/components/product/ProductCard";
import Footer from "@/components/layout/Footer";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import vendorService from "@/lib/services/vendorService";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "react-toastify";

const VendorStorePage = ({ params }) => {
  const vendorId = React.use(params)?.vendorId;
  const router = useRouter();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("products");
  const [searchQuery, setSearchQuery] = useState("");
  const [filters, setFilters] = useState({
    category: "",
    minPrice: "",
    maxPrice: "",
    sortBy: "newest",
    condition: "",
  });
  const [currentPage, setCurrentPage] = useState(1);
  const [showFilters, setShowFilters] = useState(false);
  const [productsPerPage] = useState(8);

  // Function to format member since date
  const formatMemberSince = (dateString) => {
    if (!dateString) return "New Member";

    try {
      const joinDate = new Date(dateString);
      const today = new Date();
      const months =
        (today.getFullYear() - joinDate.getFullYear()) * 12 +
        (today.getMonth() - joinDate.getMonth());

      if (months < 1) return "New Member";
      return `${months}+ months`;
    } catch (error) {
      console.error("Error formatting member since date:", error);
      return "Member";
    }
  };

  // Function to normalize vendor data from API response
  const normalizeVendorData = (data) => {
    if (!data) return null;

    try {
      const normalized = {
        ...data,
        id: data.id || data._id || vendorId,
        _id: data._id || data.id || vendorId,
        vendorName:
          data.vendorName ||
          data.name ||
          data.businessName ||
          "Nasa Nepal Vendor",
        coverImage:
          data.coverImage ||
          data.coverImageUrl ||
          "https://via.placeholder.com/1200x300/4F46E5/FFFFFF?text=Nasa Nepal",
        logo:
          data.logo ||
          data.logoUrl ||
          data.image ||
          "https://via.placeholder.com/100/4F46E5/FFFFFF?text=EN",
        followers:
          data.followers ||
          data.followerCount ||
          data.vendorFollowersCount ||
          0,
        rating: data.rating || data.averageRating || 0,
        ratingPercentage:
          data.ratingPercentage || (data.rating ? (data.rating / 5) * 100 : 0),
        isFallback: false,
      };

      return normalized;
    } catch (error) {
      console.error("Error normalizing API vendor data:", error);
      return null;
    }
  };

  // Fetch vendor details
  const { data: vendor, isLoading: isLoadingVendor } = useQuery({
    queryKey: ["vendor", vendorId],
    queryFn: async () => {
      try {
        const freshData = await vendorService.getVendorDetails(vendorId);
        const normalized = normalizeVendorData(freshData);
        if (normalized) {
          return normalized;
        }
        throw new Error("Failed to normalize vendor data");
      } catch (error) {
        console.error("Error fetching vendor details:", error);
        throw error;
      }
    },
    enabled: !!vendorId,
    retry: 1,
    staleTime: 5 * 60 * 1000,
    refetchOnMount: true,
    refetchOnWindowFocus: false,
  });

  // Fetch vendor products
  const {
    data: allProducts = [],
    isLoading: isLoadingProducts,
    error: productsError,
    refetch: refetchProducts,
  } = useQuery({
    queryKey: ["vendorProducts", vendorId],
    queryFn: async () => {
      try {
        const data = await vendorService.getVendorProducts(vendorId);
        return data;
      } catch (error) {
        console.error("Error in vendor products query:", error);
        throw error;
      }
    },
    select: (data) => {
      if (!data) return [];

      const productsArray = Array.isArray(data)
        ? data
        : data.products || data.data || [];

      // Only include products where vendorId matches common fields
      const filteredByVendor = productsArray.filter((product) => {
        // Check for vendorId in product.vendorId, product.vendor._id, product.vendor.id
        const productVendorId =
          product.vendorId ||
          (product.vendor && (product.vendor._id || product.vendor.id));
        // If vendorId is not present, include the product (fallback)
        if (!productVendorId) return true;
        return String(productVendorId) === String(vendorId);
      });

      return filteredByVendor.map((product) => {
        const getImageUrl = () => {
          if (Array.isArray(product.images) && product.images.length > 0) {
            const firstImage = product.images[0];
            if (typeof firstImage === "string" && firstImage.trim() !== "") {
              return firstImage;
            }
            if (firstImage?.url && firstImage.url.trim() !== "") {
              return firstImage.url;
            }
          }
          if (product.image && product.image.trim() !== "") {
            return product.image;
          }
          return "https://via.placeholder.com/300x300?text=No+Image+Available";
        };

        const imageUrl = getImageUrl();

        return {
          ...product,
          id: product.id || product._id,
          name: product.name || product.title || "Unnamed Product",
          description: product.description || "",
          price: Number(product.price) || 0,
          rating: product.rating?.averageRating ?? product.rating ?? 0,
          thumbnailImage: product.thumbnailImage || {
            url: imageUrl,
            altText: product.name || "Product image",
          },
          type: product.type || "product",
        };
      });
    },
    enabled: !!vendorId,
  });

  // Filter and sort products
  const filteredProducts = useMemo(() => {
    return allProducts
      .filter((product) => {
        if (activeTab === "products" && product.type !== "product")
          return false;
        if (activeTab === "services" && product.type !== "service")
          return false;
        if (activeTab === "secondhand" && product.type !== "secondhand")
          return false;

        if (
          searchQuery &&
          !product.name.toLowerCase().includes(searchQuery.toLowerCase())
        ) {
          return false;
        }

        if (filters.category) {
          if (
            typeof product.category === "object" &&
            product.category !== null
          ) {
            const categoryMatch =
              product.category.name === filters.category ||
              product.category._id === filters.category;
            if (!categoryMatch) return false;
          } else if (product.category !== filters.category) {
            return false;
          }
        }

        if (filters.minPrice && product.price < Number(filters.minPrice)) {
          return false;
        }
        if (filters.maxPrice && product.price > Number(filters.maxPrice)) {
          return false;
        }

        if (
          activeTab === "secondhand" &&
          filters.condition &&
          product.condition !== filters.condition
        ) {
          return false;
        }

        return true;
      })
      .sort((a, b) => {
        switch (filters.sortBy) {
          case "price-low":
            return a.price - b.price;
          case "price-high":
            return b.price - a.price;
          case "rating":
            return (b.rating || 0) - (a.rating || 0);
          case "newest":
          default:
            return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
        }
      });
  }, [allProducts, activeTab, searchQuery, filters]);

  // Pagination
  const totalPages = Math.ceil(filteredProducts.length / productsPerPage);
  const indexOfLastProduct = currentPage * productsPerPage;
  const indexOfFirstProduct = indexOfLastProduct - productsPerPage;
  const currentProducts = filteredProducts.slice(
    indexOfFirstProduct,
    indexOfLastProduct,
  );

  const getPageNumbers = () => {
    const pageNumbers = [];
    pageNumbers.push(1);

    let startPage = Math.max(2, currentPage - 1);
    let endPage = Math.min(totalPages - 1, currentPage + 1);

    if (currentPage <= 2) {
      endPage = Math.min(4, totalPages);
    } else if (currentPage >= totalPages - 1) {
      startPage = Math.max(totalPages - 2, 2);
    }

    if (startPage > 2) {
      pageNumbers.push("...");
    }

    for (let i = startPage; i <= endPage; i++) {
      if (i > 1 && i < totalPages) {
        pageNumbers.push(i);
      }
    }

    if (endPage < totalPages - 1) {
      pageNumbers.push("...");
    }

    if (totalPages > 1) {
      pageNumbers.push(totalPages);
    }

    return pageNumbers;
  };

  useEffect(() => {
    setCurrentPage(1);
  }, [filters, searchQuery, activeTab]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [currentPage, productsPerPage]);

  // Get unique categories
  const categories = useMemo(() => {
    const cats = new Set();
    allProducts.forEach((product) => {
      if (product.category) {
        if (typeof product.category === "object" && product.category !== null) {
          const categoryName =
            product.category.name || product.category._id || "Uncategorized";
          cats.add(categoryName);
        } else if (typeof product.category === "string") {
          cats.add(product.category);
        }
      }
    });
    return Array.from(cats).filter(Boolean);
  }, [allProducts]);

  const resetFilters = () => {
    setFilters({
      category: "",
      minPrice: "",
      maxPrice: "",
      sortBy: "newest",
      condition: "",
    });
    setSearchQuery("");
    setCurrentPage(1);
  };

  // Check follow status
  const { data: isFollowing = false, isLoading: isLoadingFollowStatus } =
    useQuery({
      queryKey: ["isFollowing", vendorId, (user?.id || user?._id)],
      queryFn: async () => {
        if (!vendorId || !(user?.id || user?._id)) {
          return false;
        }
        try {
          const response = await vendorService.checkIsFollowing(vendorId);
          const isFollowing = response?.isFollowing ?? false;
          return isFollowing;
        } catch (error) {
          console.error("Error checking follow status:", error);
          return false;
        }
      },
      enabled: !!vendorId && !!(user?.id || user?._id),
      staleTime: 0,
      refetchOnWindowFocus: true,
    });

  // Follow/Unfollow mutation
  const followMutation = useMutation({
    mutationFn: async ({ vendorId, action }) => {
      try {
        let result;
        if (action === "follow") {
          result = await vendorService.followVendor(vendorId);
        } else {
          result = await vendorService.unfollowVendor(vendorId);
        }
        return result;
      } catch (error) {
        if (
          error.response?.status === 200 &&
          error.response?.data?.message?.includes("already following")
        ) {
          return { success: true, message: "Already following vendor" };
        }
        throw error;
      }
    },
    onMutate: async ({ action }) => {
      await queryClient.cancelQueries(["isFollowing", vendorId, (user?.id || user?._id)]);
      await queryClient.cancelQueries(["vendor", vendorId]);

      const previousFollowStatus = queryClient.getQueryData([
        "isFollowing",
        vendorId,
        (user?.id || user?._id),
      ]);
      const previousVendorData = queryClient.getQueryData(["vendor", vendorId]);

      queryClient.setQueryData(
        ["isFollowing", vendorId, (user?.id || user?._id)],
        action === "follow",
      );

      if (previousVendorData) {
        const currentFollowers = previousVendorData.followers || 0;
        const newFollowers =
          action === "follow"
            ? currentFollowers + 1
            : Math.max(0, currentFollowers - 1);

        queryClient.setQueryData(["vendor", vendorId], {
          ...previousVendorData,
          followers: newFollowers,
        });
      }

      return { previousFollowStatus, previousVendorData };
    },
    onSuccess: (data, variables) => {
      toast.success(
        variables.action === "follow"
          ? "Successfully followed the vendor"
          : "Successfully unfollowed the vendor",
      );

      queryClient.invalidateQueries(["isFollowing", vendorId, (user?.id || user?._id)]);
      queryClient.invalidateQueries(["vendor", vendorId]);
    },
    onError: (error, variables, context) => {
      console.error("Follow/Unfollow error:", error);

      if (context?.previousFollowStatus !== undefined) {
        queryClient.setQueryData(
          ["isFollowing", vendorId, (user?.id || user?._id)],
          context.previousFollowStatus,
        );
      }
      if (context?.previousVendorData) {
        queryClient.setQueryData(
          ["vendor", vendorId],
          context.previousVendorData,
        );
      }

      toast.error("Failed to update follow status");
    },
    onSettled: (data, error, variables) => {
      const newFollowState =
        data?.isFollowing ?? variables?.action === "follow";

      if (vendorId && (user?.id || user?._id)) {
        queryClient.setQueryData(
          ["isFollowing", vendorId, (user?.id || user?._id)],
          newFollowState,
        );
      }

      queryClient.setQueryData(["vendor", vendorId], (oldData) => {
        if (!oldData) return oldData;
        const currentFollowers = oldData.followers || 0;
        const newFollowers = newFollowState
          ? currentFollowers + 1
          : Math.max(0, currentFollowers - 1);
        return {
          ...oldData,
          followers: newFollowers,
        };
      });

      queryClient.invalidateQueries(["isFollowing", vendorId, (user?.id || user?._id)]);
    },
  });

  // Handle follow toggle
  const handleFollowToggle = useCallback(
    async (e) => {
      e.preventDefault();
      e.stopPropagation();

      if (!user) {
        toast.error("Please login to follow vendors");
        return;
      }

      try {
        const action = isFollowing ? "unfollow" : "follow";

        const newFollowState = action === "follow";
        queryClient.setQueryData(
          ["isFollowing", vendorId, (user?.id || user?._id)],
          newFollowState,
        );

        await followMutation.mutateAsync({
          vendorId,
          action,
        });

        await queryClient.invalidateQueries({
          queryKey: ["isFollowing", vendorId, (user?.id || user?._id)],
          refetchType: "active",
        });

        await queryClient.invalidateQueries({
          queryKey: ["vendor", vendorId],
          refetchType: "active",
        });
      } catch (error) {
        console.error("Error in follow/unfollow:", error);
        try {
          const currentStatus = await vendorService.checkIsFollowing(vendorId);
          queryClient.setQueryData(
            ["isFollowing", vendorId, (user?.id || user?._id)],
            currentStatus?.isFollowing ?? false,
          );
        } catch (fetchError) {
          console.error("Error fetching current follow status:", fetchError);
          queryClient.setQueryData(
            ["isFollowing", vendorId, (user?.id || user?._id)],
            isFollowing,
          );
        }

        toast.error(error.message || "Failed to update follow status");
      }
    },
    [user, isFollowing, followMutation, vendorId, queryClient],
  );

  // Loading state
  if (
    (isLoadingVendor && !vendor) ||
    (isLoadingProducts && !allProducts?.length) ||
    isLoadingFollowStatus
  ) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  // Not found state
  if (!vendor && !isLoadingVendor) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-4 text-center">
        <User className="w-16 h-16 text-gray-400 mb-4" />
        <h2 className="text-2xl font-bold text-gray-700 mb-2">
          Vendor Not Found
        </h2>
        <p className="text-gray-500 mb-6">
          The vendor you&apos;re looking for doesn&apos;t exist or may have been
          removed.
        </p>
        <Button variant="outline" onClick={() => router.back()}>
          <ChevronLeft className="w-4 h-4 mr-2" /> Go Back
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <ProductDetailHeader />
      <div className="px-4 sm:px-6 lg:px-8">
        {/* Breadcrumbs */}
        <div className="bg-white border-b border-gray-200">
          <div className="container mx-auto px-4 py-2 sm:py-3">
            <nav className="overflow-x-auto" aria-label="Breadcrumb">
              <ol className="inline-flex items-center min-w-max space-x-1 md:space-x-2 rtl:space-x-reverse">
                <li className="inline-flex items-center">
                  <Link
                    href="/"
                    className="inline-flex items-center text-xs sm:text-sm font-medium text-gray-700 hover:text-blue-600 whitespace-nowrap"
                  >
                    <Home className="w-3 h-3 sm:w-4 sm:h-4 me-1 sm:me-2 shrink-0" />
                    <span className="truncate">Home</span>
                  </Link>
                </li>

                <li className="flex items-center">
                  <ChevronRight className="w-3 h-3 sm:w-4 sm:h-4 text-gray-400 mx-0.5 sm:mx-1 shrink-0" />
                  <span
                    className="text-xs sm:text-sm font-medium text-gray-500 truncate max-w-25 sm:max-w-50"
                    title={vendor?.vendorName || "Vendor Store"}
                  >
                    {vendor?.vendorName || "Vendor Store"}
                  </span>
                </li>
              </ol>
            </nav>
          </div>
        </div>

        {/* Cover Photo */}
        <div className="h-48 md:h-56 lg:h-64 bg-linear-to-r from-blue-600 to-purple-600 relative overflow-hidden z-0">
          <div className="absolute inset-0 z-10 flex items-center justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/assets/vendor-cover.webp"
              alt="Vendor Cover"
              className="w-full h-full object-cover"
              style={{
                objectPosition: "center center",
                zIndex: 10,
              }}
              onError={(e) => {
                e.target.style.display = "none";
                e.target.parentElement.className =
                  "absolute inset-0 flex items-center justify-center bg-linear-to-r from-blue-600 to-purple-600 z-10";
              }}
            />
          </div>
          <div className="absolute inset-0 bg-linear-to-t from-black/30 to-transparent z-20" />
        </div>

        {/* Vendor Header */}
        <div className="container mx-auto px-4 -mt-16 relative z-10">
          <div className="bg-white rounded-lg shadow-sm overflow-hidden">
            <div className="p-4">
              <div className="flex items-start gap-4">
                <div className="w-16 h-16 bg-gray-100 rounded-full shrink-0 flex items-center justify-center border-2 border-white shadow-sm">
                  <span className="text-gray-600 font-medium text-xl">
                    {vendor?.vendorName?.charAt(0) || "V"}
                  </span>
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <div>
                      <h1 className="text-xl font-bold text-gray-900">
                        {vendor?.vendorName || "Vendor"}
                      </h1>
                      <div className="flex items-center gap-2 mt-1">
                        <div className="flex items-center text-yellow-400">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Star
                              key={star}
                              className={`w-4 h-4 ${star <= Math.floor(vendor?.rating || 2) ? "fill-current" : ""}`}
                            />
                          ))}
                          <span className="ml-1 text-sm text-gray-600">
                            ({vendor?.rating?.toFixed(1) || "2"})
                          </span>
                        </div>
                        <span className="text-sm text-gray-500">•</span>
                        <span className="text-sm text-gray-600">
                          {vendor?.followers || 0} Followers
                        </span>
                      </div>
                      <div className="mt-1">
                        <span className="text-sm text-gray-600">
                          Member since{" "}
                          {formatMemberSince(
                            vendor?.createdAt || vendor?.memberSince,
                          )}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2 mt-2 sm:mt-0">
                      <Button
                        variant={isFollowing ? "default" : "outline"}
                        size="sm"
                        disabled={
                          followMutation.isPending || isLoadingFollowStatus
                        }
                        className={`h-9 w-full sm:w-auto transition-all duration-200 ${
                          isFollowing
                            ? "bg-blue-600 hover:bg-blue-700 shadow-sm text-white"
                            : "border-blue-600 text-blue-600 hover:bg-blue-50 hover:border-blue-700 hover:text-blue-700"
                        } ${followMutation.isPending ? "opacity-70 cursor-wait" : "cursor-pointer"}`}
                        onClick={handleFollowToggle}
                        title={
                          !user
                            ? "Please login to follow vendors"
                            : isFollowing
                              ? "Click to unfollow"
                              : "Click to follow"
                        }
                      >
                        {followMutation.isPending ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin mr-2" />
                            {isFollowing ? "UNFOLLOWING..." : "FOLLOWING..."}
                          </>
                        ) : isFollowing ? (
                          <>
                            <UserCheck className="w-4 h-4 mr-1.5" />
                            FOLLOWING
                          </>
                        ) : (
                          <>
                            <UserPlus className="w-4 h-4 mr-1.5" />
                            FOLLOW
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Tabs */}
            <div className="mt-4 border-b border-gray-200">
              <nav className="flex overflow-x-auto -mb-px">
                {["Products", "Services", "Secondhand"].map((tab) => {
                  const tabValue = tab.toLowerCase();
                  const isActive = activeTab === tabValue;
                  return (
                    <button
                      key={tab}
                      className={`py-3 px-4 border-b-2 font-medium text-sm whitespace-nowrap ${
                        isActive
                          ? "border-blue-500 text-blue-600"
                          : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                      }`}
                      onClick={() => setActiveTab(tabValue)}
                    >
                      {tab}
                    </button>
                  );
                })}
              </nav>
            </div>

            {/* Search and Filter Bar */}
            <div className="mt-4 sm:mt-6">
              <div className="flex flex-row items-center gap-2 sm:gap-3 w-full">
                <div className="relative flex-1 min-w-0">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Search className="h-4 w-4 sm:h-5 sm:w-5 text-gray-400" />
                  </div>
                  <Input
                    type="text"
                    placeholder={`Search ${activeTab}...`}
                    className="pl-9 sm:pl-10 pr-3 sm:pr-4 py-1.5 sm:py-2 h-9 sm:h-11 text-sm sm:text-base"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        setCurrentPage(1);
                      }
                    }}
                  />
                </div>

                <div className="shrink-0">
                  <Button
                    variant={showFilters ? "secondary" : "outline"}
                    onClick={() => setShowFilters(!showFilters)}
                    className="h-9 w-9 sm:h-11 sm:w-auto sm:px-4 flex items-center justify-center sm:gap-2 p-0 sm:py-2"
                    size="sm"
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-4 w-4 sm:h-5 sm:w-5"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"
                      />
                    </svg>
                    <span className="sr-only sm:not-sr-only sm:inline">
                      Filters
                    </span>
                    {Object.values(filters).some(Boolean) && (
                      <span className="absolute -top-1 -right-1 h-4 w-4 sm:h-5 sm:w-5 bg-blue-500 text-white text-[10px] sm:text-xs rounded-full flex items-center justify-center">
                        {Object.values(filters).filter(Boolean).length}
                      </span>
                    )}
                  </Button>
                </div>
              </div>

              {/* Filters Panel */}
              {showFilters && (
                <div className="mt-4 bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden transition-all duration-200">
                  <div className="p-4 border-b border-gray-100 bg-gray-50">
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-medium text-gray-900">
                        Filters
                      </h3>
                      <button
                        onClick={() => setShowFilters(false)}
                        className="text-gray-400 hover:text-gray-500"
                      >
                        <svg
                          className="h-5 w-5"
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
                  </div>

                  <div className="p-4 space-y-6">
                    {/* Category Filter */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Category
                      </label>
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                        <button
                          onClick={() =>
                            setFilters({ ...filters, category: "" })
                          }
                          className={`px-3 py-2 rounded-md text-sm font-medium ${!filters.category ? "bg-blue-100 text-blue-700" : "bg-gray-100 text-gray-700 hover:bg-gray-200"}`}
                        >
                          All Categories
                        </button>
                        {categories.map((category) => (
                          <button
                            key={category}
                            onClick={() => setFilters({ ...filters, category })}
                            className={`px-3 py-2 rounded-md text-sm font-medium ${
                              filters.category === category
                                ? "bg-blue-100 text-blue-700"
                                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                            }`}
                          >
                            {category}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Price Range Filter */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Price Range
                      </label>
                      <div className="flex flex-col sm:flex-row gap-4">
                        <div className="flex-1">
                          <label className="block text-xs text-gray-500 mb-1">
                            Min Price (Rs.)
                          </label>
                          <Input
                            type="number"
                            placeholder="Min"
                            value={filters.minPrice}
                            onChange={(e) =>
                              setFilters({
                                ...filters,
                                minPrice: e.target.value,
                              })
                            }
                            className="w-full"
                            min="0"
                          />
                        </div>
                        <div className="flex items-center justify-center mt-6 sm:mt-0">
                          <span className="text-gray-400">-</span>
                        </div>
                        <div className="flex-1">
                          <label className="block text-xs text-gray-500 mb-1">
                            Max Price (Rs.)
                          </label>
                          <Input
                            type="number"
                            placeholder="Max"
                            value={filters.maxPrice}
                            onChange={(e) =>
                              setFilters({
                                ...filters,
                                maxPrice: e.target.value,
                              })
                            }
                            className="w-full"
                            min={filters.minPrice || "0"}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Sort By */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Sort By
                      </label>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {[
                          { value: "newest", label: "Newest" },
                          { value: "price-low", label: "Price: Low to High" },
                          { value: "price-high", label: "Price: High to Low" },
                          { value: "rating", label: "Top Rated" },
                        ].map((option) => (
                          <button
                            key={option.value}
                            onClick={() =>
                              setFilters({ ...filters, sortBy: option.value })
                            }
                            className={`px-3 py-2 rounded-md text-sm font-medium text-left ${
                              filters.sortBy === option.value
                                ? "bg-blue-100 text-blue-700"
                                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                            }`}
                          >
                            {option.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Condition Filter (only for Secondhand tab) */}
                    {activeTab === "secondhand" && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Condition
                        </label>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                          {[
                            { value: "", label: "All" },
                            { value: "new", label: "New" },
                            { value: "like_new", label: "Like New" },
                            { value: "good", label: "Good" },
                            { value: "fair", label: "Fair" },
                          ].map((option) => (
                            <button
                              key={option.value}
                              onClick={() =>
                                setFilters({
                                  ...filters,
                                  condition: option.value,
                                })
                              }
                              className={`px-3 py-2 rounded-md text-sm font-medium ${
                                filters.condition === option.value
                                  ? "bg-blue-100 text-blue-700"
                                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                              }`}
                            >
                              {option.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Filter Actions */}
                  <div className="bg-gray-50 px-4 py-3 flex justify-between border-t border-gray-200">
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="text-sm font-medium text-gray-700 hover:text-gray-900"
                    >
                      Clear all filters
                    </button>
                    <div className="flex space-x-3">
                      <Button
                        variant="outline"
                        onClick={() => setShowFilters(false)}
                        className="px-4 py-2"
                      >
                        Cancel
                      </Button>
                      <Button
                        onClick={() => {
                          setCurrentPage(1);
                          setShowFilters(false);
                        }}
                        className="px-4 py-2 bg-blue-600 hover:bg-blue-700"
                      >
                        Apply Filters
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Products Grid */}
        <div className="mt-6">
          {isLoadingProducts ? (
            <div className="flex justify-center items-center py-20">
              <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
              <span className="ml-2">Loading products...</span>
            </div>
          ) : productsError ? (
            <div className="text-center py-10">
              <p className="text-red-500">
                Failed to load products. Please try again.
              </p>
              <Button
                variant="outline"
                className="mt-2"
                onClick={() => refetchProducts()}
              >
                Retry
              </Button>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="col-span-full text-center py-10">
              <p className="text-gray-500">
                No {activeTab} found matching your criteria.
              </p>
              <Button variant="outline" className="mt-2" onClick={resetFilters}>
                Clear Filters
              </Button>
            </div>
          ) : (
            <div className="mb-8 grid grid-cols-2 items-stretch gap-2.5 sm:gap-3 md:grid-cols-3 lg:grid-cols-4">
              {currentProducts.map((product) => (
                <div
                  key={product.id || product._id}
                  className="flex min-w-0 items-stretch"
                >
                  <ProductCard
                    product={product}
                    smallCard
                    showBuyNow
                    className="h-full w-full"
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Pagination */}
        {filteredProducts.length > 0 && totalPages > 1 && (
          <div className="mt-8">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white p-4 rounded-lg shadow-sm">
              <div className="text-sm text-gray-600 text-center sm:text-left">
                Page {currentPage} of {totalPages} • Showing{" "}
                {indexOfFirstProduct + 1} to{" "}
                {Math.min(indexOfLastProduct, filteredProducts.length)} of{" "}
                {filteredProducts.length} products
              </div>

              <div className="flex items-center justify-center gap-2 w-full sm:w-auto">
                <button
                  onClick={() =>
                    setCurrentPage((prev) => Math.max(prev - 1, 1))
                  }
                  disabled={currentPage === 1}
                  className="px-4 py-2 text-sm font-medium rounded-md border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Previous
                </button>

                <div className="flex sm:hidden items-center">
                  <span className="text-sm font-medium">
                    {currentPage} / {totalPages}
                  </span>
                </div>

                <div className="hidden sm:flex items-center gap-1">
                  {getPageNumbers().map((pageNum, index) => (
                    <button
                      key={index}
                      onClick={() =>
                        typeof pageNum === "number" && setCurrentPage(pageNum)
                      }
                      disabled={pageNum === "..."}
                      className={`w-10 h-10 flex items-center justify-center rounded-md text-sm font-medium ${
                        currentPage === pageNum
                          ? "bg-blue-600 text-white border border-blue-600 hover:bg-blue-700"
                          : pageNum === "..."
                            ? "bg-transparent text-gray-400 cursor-default"
                            : "bg-white text-gray-700 border border-gray-300 hover:bg-gray-50"
                      }`}
                    >
                      {pageNum}
                    </button>
                  ))}
                </div>

                <button
                  onClick={() =>
                    setCurrentPage((prev) => Math.min(prev + 1, totalPages))
                  }
                  disabled={currentPage === totalPages}
                  className="px-4 py-2 text-sm font-medium rounded-md border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
      <Footer />
    </div>
  );
};

export default VendorStorePage;
