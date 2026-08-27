"use client";

import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { FormProvider, useForm } from "react-hook-form";
import Image from "next/image";
import productService from "@/lib/services/productService";
import {
  getAllProvinces,
  getDistrictsByProvince,
  getMunicipalitiesByDistrict,
} from "@/lib/services/addressService";
import subCategoryService from "@/lib/services/subCategoryService";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import ProductMediaSlider from "@/components/product/ProductMediaSlider";
import ProductDetailHeader from "@/components/product/ProductDetailHeader";
import AddressSelector from "@/components/AddressSelector";
import Footer from "@/components/layout/Footer";
import { PageDetailSkeleton } from "@/components/ui/LoadingSkeleton";
import {
  Heart,
  Star,
  ChevronRight,
  Home,
  Minus,
  Plus,
  ChevronLeft,
  ArrowRight,
  User,
  Calendar,
  PackageSearch,
  MapPin,
  X,
} from "lucide-react";
import useEmblaCarousel from "embla-carousel-react";
import wishlistService from "@/lib/services/wishlistService";
import { useAuth } from "@/contexts/AuthContext";
import AddToCartButton from "@/components/product/AddToCartButton";
import { toast } from "react-toastify";
import ReviewSection from "@/components/product/ReviewSection";
import { FaShare } from "react-icons/fa";
import { mapAddressToBackend } from "@/lib/schema/addressSchema";

const fallbackImage = (product) => ({
  type: "image",
  url: product?.thumbnailImage?.url || "/assets/default.png",
  altText: product?.thumbnailImage?.altText || product?.name || "Product image",
});

export default function ProductPage({ params }) {
  // Extract productSlug from params
  const productSlug = React.use(params)?.slug;

  const { user: loggedInUser, openAuthModal, updateProfile, fetchUser } = useAuth();
  const user = loggedInUser; // Make a local copy
  const router = useRouter();
  const getAddressId = (address) => address?.id || address?._id || "";
  const [subCategories, setSubCategories] = useState([]);
  const [showLocationDropdown, setShowLocationDropdown] = useState(false);
  const [isAddressDialogOpen, setIsAddressDialogOpen] = useState(false);
  const [deliveryMethod, setDeliveryMethod] = useState("delivery");
  const [isSavingAddress, setIsSavingAddress] = useState(false);
  const addressPickerRef = useRef(null);

  useEffect(() => {
    if (!showLocationDropdown) return undefined;

    const closeAddressPicker = (event) => {
      if (event.key === "Escape") setShowLocationDropdown(false);
      if (
        event.type === "pointerdown" &&
        addressPickerRef.current &&
        !addressPickerRef.current.contains(event.target)
      ) {
        setShowLocationDropdown(false);
      }
    };

    document.addEventListener("keydown", closeAddressPicker);
    document.addEventListener("pointerdown", closeAddressPicker);
    return () => {
      document.removeEventListener("keydown", closeAddressPicker);
      document.removeEventListener("pointerdown", closeAddressPicker);
    };
  }, [showLocationDropdown]);
  const addressForm = useForm({
    defaultValues: {
      address: {
        type: "home",
        province: "",
        district: "",
        municipality: "",
        area: "",
        landmark: "",
        postalCode: "",
        fullName: "",
        phone: "",
      },
    },
  });
  // Format address for display
  const formatAddress = (address) => {
    if (!address) return "";

    const province = address.provinceId ?? address.province;
    const district = address.districtId ?? address.district;
    const municipality =
      address.municipalityId ?? address.municipality ?? address.municipality;

    // Modern Nepal address format (province, district, municipality, etc)
    if (province || district || municipality) {
      const parts = [];
      if (address.area) parts.push(address.area);
      if (address.street && address.street !== address.area) {
        parts.push(address.street);
      }
      if (municipality) {
        parts.push(
          (typeof municipality === "object"
              ? municipality.name
              : municipality),
        );
      }
      if (district) {
        parts.push(
          (typeof district === "object" ? district.name : district),
        );
      }
      if (province) {
        parts.push(
          (typeof province === "object" ? province.name : province),
        );
      }
      return parts.filter(Boolean).join(", ");
    }

    // Legacy address format
    const { street, state, country, postalCode } = address || {};
    return [street, state, country, postalCode].filter(Boolean).join(", ");
  };

  // State to track the selected address
  const [selectedAddress, setSelectedAddress] = useState(() => {
    // Try to get the selected address ID from localStorage
    if (typeof window !== "undefined") {
      const savedAddressId = localStorage.getItem("selectedAddressId");
      console.log(loggedInUser, "ops", user);
      if (
        savedAddressId &&
        user?.addresses?.some((addr) => getAddressId(addr) === savedAddressId)
      ) {
        const address = user.addresses.find(
          (addr) => getAddressId(addr) === savedAddressId,
        );
        return address
          ? {
              ...address,
              formattedAddress: formatAddress(address),
            }
          : null;
      }
    }
    return null;
  });

  const selectedProvince =
    selectedAddress?.provinceId ?? selectedAddress?.province;
  const selectedDistrict =
    selectedAddress?.districtId ?? selectedAddress?.district;
  const selectedMunicipalityValue =
    selectedAddress?.municipalityId ??
    selectedAddress?.municipality ??
    selectedAddress?.municipality;
  const selectedProvinceId =
    typeof selectedProvince === "object"
      ? selectedProvince?._id || selectedProvince?.id
      : selectedProvince;
  const selectedDistrictId =
    typeof selectedDistrict === "object"
      ? selectedDistrict?._id || selectedDistrict?.id
      : selectedDistrict;
  const selectedLocationMunicipalityId =
    typeof selectedMunicipalityValue === "object"
      ? selectedMunicipalityValue?._id || selectedMunicipalityValue?.id
      : selectedMunicipalityValue;

  const { data: addressProvinces = [] } = useQuery({
    queryKey: ["address-provinces"],
    queryFn: getAllProvinces,
    enabled: !!selectedAddress,
  });
  const { data: addressDistricts = [] } = useQuery({
    queryKey: ["address-districts", selectedProvinceId],
    queryFn: () => getDistrictsByProvince(selectedProvinceId),
    enabled: !!selectedProvinceId,
  });
  const { data: addressMunicipalities = [] } = useQuery({
    queryKey: [
      "address-municipalities",
      selectedProvinceId,
      selectedDistrictId,
    ],
    queryFn: () =>
      getMunicipalitiesByDistrict(selectedProvinceId, selectedDistrictId),
    enabled: !!selectedProvinceId && !!selectedDistrictId,
  });

  const selectedAddressDisplay = selectedAddress
    ? [
        selectedAddress.area,
        (typeof selectedMunicipalityValue === "object"
            ? selectedMunicipalityValue.name
            : addressMunicipalities.find(
                (item) =>
                  (item._id || item.id) === selectedLocationMunicipalityId,
              )?.name),
        (typeof selectedDistrict === "object"
            ? selectedDistrict.name
            : addressDistricts.find(
                (item) => (item._id || item.id) === selectedDistrictId,
              )?.name),
        (typeof selectedProvince === "object"
            ? selectedProvince.name
            : addressProvinces.find(
                (item) => (item._id || item.id) === selectedProvinceId,
              )?.name),
      ]
        .filter(Boolean)
        .join(", ")
    : "";

  // Get the best available address (home > billing > office > first available)
  const getBestAddress = (addresses = []) => {
    if (!addresses || !Array.isArray(addresses) || addresses.length === 0)
      return null;

    const validAddresses = addresses.filter(
      (addr) => addr && typeof addr === "object",
    );

    // Use the profile default address first. This is independent from a
    // temporary delivery selection made on the product or checkout page.
    const defaultAddress = validAddresses.find((addr) => addr.isDefault);
    if (defaultAddress) return defaultAddress;

    // Then use a home address as a sensible fallback.
    const homeAddress = validAddresses.find((addr) => addr.type === "home");
    if (homeAddress) return homeAddress;

    // Then check for other types
    const billingAddress = validAddresses.find(
      (addr) => addr.type === "billing",
    );
    if (billingAddress) return billingAddress;

    const officeAddress = validAddresses.find((addr) => addr.type === "office");
    if (officeAddress) return officeAddress;

    // Return first valid address if no preferred type found
    return validAddresses.length > 0 ? validAddresses[0] : null;
  };

  // Get the best address for the current user
  const bestAddress = useMemo(() => {
    if (!user || !user.addresses) return null;
    const best = getBestAddress(user.addresses);
    return best
      ? {
          ...best,
          formattedAddress: formatAddress(best),
        }
      : null;
  }, [user]);

  // Set selected address when user or best address changes
  useEffect(() => {
    if (bestAddress && !selectedAddress) {
      setSelectedAddress(bestAddress);
    }
  }, [bestAddress, selectedAddress]);

  // Save selected address ID to localStorage when it changes
  useEffect(() => {
    const selectedAddressId = getAddressId(selectedAddress);
    if (selectedAddressId) {
      localStorage.setItem("selectedAddressId", selectedAddressId);
    }
  }, [selectedAddress]);

  // Handle address selection
  const handleAddressSelect = (address) => {
    const newAddress = {
      ...address,
      formattedAddress: formatAddress(address),
    };
    setSelectedAddress(newAddress);
    setShowLocationDropdown(false);

    // Save to localStorage
    const addressId = getAddressId(address);
    if (addressId) {
      localStorage.setItem("selectedAddressId", addressId);
    }
  };

  // Navigate to profile's address tab
  const handleAddNewAddress = () => {
    if (!user) {
      openAuthModal("login");
      return;
    }
    addressForm.reset();
    setDeliveryMethod("delivery");
    setShowLocationDropdown(false);
    setIsAddressDialogOpen(true);
  };

  const handleSaveDeliveryAddress = async (values) => {
    const address = values.address;
    const recipientName = address.fullName?.trim();
    const recipientPhone = address.phone?.trim();

    if (deliveryMethod === "delivery" && (!recipientName || !recipientPhone)) {
      toast.error("Please enter the delivery recipient's name and phone number.");
      return;
    }
    if (deliveryMethod === "delivery" && !/^\d{10}$/.test(recipientPhone)) {
      toast.error("Please enter a valid 10-digit delivery phone number.");
      return;
    }

    try {
      setIsSavingAddress(true);
      const newAddress = { ...address };
      if (deliveryMethod === "delivery") {
        newAddress.fullName = recipientName;
        newAddress.phone = recipientPhone;
      } else {
        delete newAddress.fullName;
        delete newAddress.phone;
      }
      const normalizedAddresses = (user?.addresses || []).map((savedAddress) => ({
        ...(savedAddress.id || savedAddress._id
          ? { _id: savedAddress.id || savedAddress._id }
          : {}),
        ...mapAddressToBackend(savedAddress),
      }));
      await updateProfile({ addresses: [...normalizedAddresses, newAddress] });
      const refreshedUser = await fetchUser();
      const savedAddresses = refreshedUser?.user?.addresses || [];
      const savedAddress = savedAddresses[savedAddresses.length - 1];
      if (savedAddress) handleAddressSelect(savedAddress);
      setIsAddressDialogOpen(false);
      toast.success("Delivery address saved.");
    } catch (error) {
      toast.error(
        error?.response?.data?.message ||
          error?.response?.data?.error?.message ||
          "Could not save the delivery address. Please check the details and try again.",
      );
    } finally {
      setIsSavingAddress(false);
    }
  };

  // Fetch subcategories for navigation
  useEffect(() => {
    subCategoryService
      .getSubCategories({
        page: 1,
        size: 100,
        searchTerm: "",
        status: "active",
        sortBy: "name",
        sortOrder: "asc",
      })
      .then((res) => {
        setSubCategories(res?.data || []);
      })
      .catch((error) => {
        console.error("Failed to fetch subcategories:", error);
        setSubCategories([]);
      });
  }, []);

  const {
    data: product,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["product", productSlug],
    queryFn: async () => {
      if (!productSlug) return null;
      const response = await productService.getProductBySlug(productSlug);
      return response?.data ?? response ?? null;
    },
    enabled: !!productSlug,
    refetchOnWindowFocus: true,
    retry: false,
  });

  const resolvedProductId = product?.id || product?._id || null;
  const isProductOutOfStock = product
    ? product.variants?.length > 0
      ? product.variants.every((variant) => Number(variant.quantity || 0) <= 0)
      : Number(product.quantity || 0) <= 0
    : false;

  // Fetch related products from same subcategory
  const { data: relatedProductsData } = useQuery({
    queryKey: [
      "relatedProducts",
      product?.subCategory?.[0]?.id,
      resolvedProductId,
    ],
    queryFn: async () => {
      const firstSubCategory = product?.subCategory?.[0];
      if (!firstSubCategory?.id) return [];
      const response = await productService.getProducts({
        subCategoryId: [firstSubCategory.id],
        page: 1,
        size: 20, // Increased to show more related products
        status: "active",
      });
      const products = response.data?.products || [];
      console.log("Fetched related products:", products.length, products); // Debug log
      return products;
    },
    enabled: !!product?.subCategory?.[0]?.id && !!resolvedProductId,
  });

  const relatedProducts = useMemo(
    () => relatedProductsData || [],
    [relatedProductsData],
  );

  // Variant selection logic
  const [selectedVariant, setSelectedVariant] = useState(null);

  // Function to handle variant navigation
  const scrollToVariant = useCallback(
    (direction) => {
      const container = document.querySelector(".variants-scroll");
      if (!container || !selectedVariant) return;

      const variants = Array.from(document.querySelectorAll(".variant-item"));
      const currentIndex = variants.findIndex(
        (v) => v.getAttribute("data-variant-id") === selectedVariant.id,
      );

      if (currentIndex === -1) return;

      let targetIndex;
      if (direction === "left" && currentIndex > 0) {
        targetIndex = currentIndex - 1;
      } else if (direction === "right" && currentIndex < variants.length - 1) {
        targetIndex = currentIndex + 1;
      } else {
        return; // Already at the edge
      }

      const targetVariant = variants[targetIndex];
      if (!targetVariant) return;

      // Scroll to the target variant
      targetVariant.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
        inline: "center",
      });

      // Update the selected variant
      const variantId = targetVariant.getAttribute("data-variant-id");
      const newVariant = product?.variants?.find((v) => v.id === variantId);
      if (newVariant) {
        setSelectedVariant(newVariant);
      }
    },
    [selectedVariant, product?.variants],
  );

  // Always select default variant on initial load and when product or defaultVariant changes
  useEffect(() => {
    if (product?.variants?.length > 0) {
      // Find default variant or fallback to first variant
      const defaultVariant =
        product.variants.find(
          (v) => v.isDefault && Number(v.quantity || 0) > 0,
        ) ||
        product.variants.find((v) => Number(v.quantity || 0) > 0) ||
        product.variants.find((v) => v.isDefault) ||
        product.variants[0];
      setSelectedVariant(defaultVariant);
    } else {
      setSelectedVariant(null);
    }
  }, [product]);

  const [isInWishlist, setIsInWishlist] = useState(false);
  const checkWishlistStatus = useCallback(async () => {
    if (!resolvedProductId) return;
    if (loggedInUser) {
      const response =
        await wishlistService.checkProductInWishlist(resolvedProductId);
      setIsInWishlist(response?.data?.inWishlist);
    } else {
      const isInLocalWishlist =
        wishlistService.localCheckProductInWishlist(resolvedProductId);
      setIsInWishlist(isInLocalWishlist);
    }
  }, [loggedInUser, resolvedProductId]);

  useEffect(() => {
    checkWishlistStatus();
  }, [loggedInUser, resolvedProductId, checkWishlistStatus]);

  const handleAddToWishlist = async () => {
    try {
      if (!resolvedProductId) return;
      if (!loggedInUser) {
        toast.info("Please login to add to wishlist");
        if (openAuthModal) openAuthModal("login");
        return;
      }
      await wishlistService.addToWishlist(resolvedProductId);
      setIsInWishlist(true);
    } catch (error) {
      console.error("Error adding to wishlist:", error);
    } finally {
      checkWishlistStatus();
    }
  };

  const handleRemoveFromWishlist = async () => {
    try {
      if (!resolvedProductId) return;
      if (loggedInUser) {
        await wishlistService.removeFromWishlist(resolvedProductId);
      } else {
        wishlistService.localRemoveFromWishlist(resolvedProductId);
      }
    } catch (error) {
      console.error("Error removing from wishlist:", error);
    } finally {
      checkWishlistStatus();
    }
  };

  const handleBuyNow = async () => {
    if (!product) return;

    if (product.quantity <= 0) {
      toast.error("This product is out of stock");
      return;
    }

    if (!user) {
      toast.info("Please login to proceed to checkout");
      openAuthModal("login");
      return;
    }

    try {
      const cartService = (await import("@/lib/services/cartService")).default;
      const variantId = selectedVariant?.id || selectedVariant?._id || null;
      const productId = product.id || product._id;
      if (!productId) {
        toast.error("Product information is not available.");
        return;
      }

      await cartService.addToCart(productId, quantity, variantId);

      if (typeof window !== "undefined") {
        window.sessionStorage.setItem(
          "buyNowItem",
          JSON.stringify({
            productId,
            variantId,
            quantity,
          }),
        );
      }

      // Redirect directly to checkout
      router.push("/order/new");
    } catch (error) {
      console.error("Failed to process Buy Now:", error);
      toast.error(
        error.response?.data?.message || "Failed to process Buy Now.",
      );
    }
  };

  // Quantity state
  const [quantity, setQuantity] = useState(product?.minimumOrderQuantity || 1);

  useEffect(() => {
    setQuantity(product?.minimumOrderQuantity || 1);
  }, [product?.minimumOrderQuantity, resolvedProductId]);

  let medias = [];
  if (product?.variants && product.variants.length > 0) {
    // Only show selected variant's images
    if (selectedVariant?.medias?.length > 0) {
      medias = selectedVariant.medias;
    } else {
      // Fallback: show product's main image or placeholder
      medias = [fallbackImage(product)];
    }
  } else {
    // No variants: show product's medias or fallback
    medias =
      product?.medias?.length > 0 ? product.medias : [fallbackImage(product)];
  }

  // Function to get subcategory IDs for category navigation
  const getSubCategoryIds = async (cat) => {
    try {
      // First check if the category already has subcategories populated
      if (Array.isArray(cat.subCategories) && cat.subCategories.length > 0) {
        return cat.subCategories
          .filter((sc) => sc.status === "active")
          .map((sc) => sc.id);
      }

      // If not, fetch the category with subcategories from API
      const response = await categoryService.getCategoryById(cat.id);
      const categoryWithSubCategories = response;
      console.log("fetched category", categoryWithSubCategories);

      if (
        Array.isArray(categoryWithSubCategories.subcategories) &&
        categoryWithSubCategories.subcategories.length > 0
      ) {
        return categoryWithSubCategories.subcategories
          .filter((sc) => sc.status === "active")
          .map((sc) => sc.id);
      }

      // Fallback to local subCategories if needed
      return subCategories
        .filter((sc) => sc.category?.id === cat.id && sc.status === "active")
        .map((sc) => sc.id);
    } catch (error) {
      console.error("Error fetching category subcategories:", error);
      // Fallback to local subCategories on error
      return subCategories
        .filter((sc) => sc.category?.id === cat.id && sc.status === "active")
        .map((sc) => sc.id);
    }
  };

  // Helper functions to reduce cognitive complexity
  const renderBreadcrumbs = () => {
    // Get the first subcategory and its category (since there can be multiple now)
    const firstSubCategory = product?.subCategory?.[0];
    const category = firstSubCategory?.category;

    return (
      <nav className="flex items-center space-x-2 text-sm">
        <Home className="w-4 h-4 text-gray-400" />
        <button
          onClick={() => {
            navigate({
              to: "/",
            });
          }}
          className="text-gray-500 hover:text-blue-600 transition-colors"
        >
          Home
        </button>
        <ChevronRight className="w-4 h-4 text-gray-400" />
        {category ? (
          <button
            onClick={async () => {
              const subCategoryIds = await getSubCategoryIds(category);
              navigate({
                to: "/products/",
                search: {
                  categoryId: [category.id],
                  subCategoryId: subCategoryIds,
                },
              });
            }}
            className="text-gray-500 hover:text-blue-600 transition-colors"
          >
            {category.name}
          </button>
        ) : (
          <span className="text-gray-500">Category</span>
        )}
        <ChevronRight className="w-4 h-4 text-gray-400" />
        {firstSubCategory ? (
          <button
            onClick={() => {
              navigate({
                to: "/products/",
                search: {
                  categoryId: [firstSubCategory.category.id],
                  subCategoryId: [firstSubCategory.id],
                },
              });
            }}
            className="text-gray-500 hover:text-blue-600 transition-colors"
          >
            {firstSubCategory.name}
          </button>
        ) : (
          <span className="text-gray-500">Subcategory</span>
        )}
        <ChevronRight className="w-4 h-4 text-gray-400" />
        <span className="text-gray-900 font-medium truncate">
          {product.name}
        </span>
      </nav>
    );
  };

  // Related Products Carousel Component
  const RelatedProductsCarousel = ({ products, currentProductId }) => {
    // Filter out the current product from related products
    const filteredProducts = products.filter(
      (product) => product.id !== currentProductId,
    );
    console.log(
      "Filtered related products:",
      filteredProducts.length,
      filteredProducts,
    );

    const [emblaRef, emblaApi] = useEmblaCarousel({
      align: "start",
      slidesToScroll: 2,
      containScroll: "trimSnaps",
      dragFree: true,
      breakpoints: {
        "(min-width: 480px)": { slidesToScroll: 2 },
        "(min-width: 768px)": { slidesToScroll: 3 },
        "(min-width: 1024px)": { slidesToScroll: 4 },
        "(min-width: 1280px)": { slidesToScroll: 5 },
      },
    });

    const scrollPrev = useCallback(() => emblaApi?.scrollPrev(), [emblaApi]);
    const scrollNext = useCallback(() => emblaApi?.scrollNext(), [emblaApi]);
    const canScrollPrev = useMemo(
      () => emblaApi?.canScrollPrev() || false,
      [emblaApi],
    );
    const canScrollNext = useMemo(
      () => emblaApi?.canScrollNext() || false,
      [emblaApi],
    );

    if (filteredProducts.length === 0) return null;

    return (
      <div className="relative mt-12">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl font-bold text-gray-900">You May Also Like</h3>
        </div>

        <div className="relative">
          <div className="overflow-hidden" ref={emblaRef}>
            <div className="flex">
              {filteredProducts.map((product) => (
                <div
                  key={product.id || product._id}
                  className="flex-none px-2 w-1/2 sm:w-1/3 md:w-1/4 lg:w-1/5 xl:w-1/6"
                >
                  <div
                    className="bg-white rounded-lg border border-gray-200 overflow-hidden hover:shadow-md transition-shadow cursor-pointer"
                    onClick={() =>
                      router.push(`/product/${product.id || product._id}`)
                    }
                  >
                    <div className="aspect-square bg-gray-100 relative">
                      <Image
                        src={
                          product.thumbnailImage?.url || "/assets/default.png"
                        }
                        alt={product.name}
                        className="w-full h-full object-cover"
                        fill
                        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                        onError={(e) => {
                          e.target.src = "/assets/default.png";
                        }}
                      />
                      {product.isSecondHand && (
                        <div className="absolute top-2 left-2 bg-amber-100 text-amber-800 text-xs font-medium px-2 py-1 rounded">
                          Second Hand
                        </div>
                      )}
                    </div>
                    <div className="p-3">
                      <h4 className="font-medium text-gray-900 text-sm line-clamp-2 h-10 mb-1">
                        {product.name}
                      </h4>
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-gray-900">
                          Rs. {product.price?.toLocaleString()}
                        </span>
                        <div className="flex items-center text-amber-400">
                          <Star className="w-4 h-4 fill-current" />
                          <span className="text-xs text-gray-600 ml-1">
                            {typeof product.rating === "number"
                              ? product.rating.toFixed(1)
                              : "N/A"}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <button
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              scrollPrev();
            }}
            disabled={!canScrollPrev}
            className={`absolute left-0 top-1/2 -translate-y-1/2 z-10 p-2 rounded-full bg-white shadow-md border border-gray-200 text-gray-700 hover:bg-gray-50 transition-all transform -translate-x-1/2 ${
              !canScrollPrev
                ? "opacity-30 cursor-not-allowed"
                : "cursor-pointer"
            }`}
            aria-label="Previous slide"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              scrollNext();
            }}
            disabled={!canScrollNext}
            className={`absolute right-0 top-1/2 -translate-y-1/2 z-10 p-2 rounded-full bg-white shadow-md border border-gray-200 text-gray-700 hover:bg-gray-50 transition-all transform translate-x-1/2 ${
              !canScrollNext
                ? "opacity-30 cursor-not-allowed"
                : "cursor-pointer"
            }`}
            aria-label="Next slide"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>
    );
  };

  return (
    <>
      <ProductDetailHeader productId={resolvedProductId} />
      {isAddressDialogOpen && (
        <div className="fixed inset-0 z-[100] flex items-end bg-slate-950/45 p-0 backdrop-blur-[1px] sm:items-center sm:justify-center sm:p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delivery-address-title"
            className="max-h-[92vh] w-full overflow-y-auto rounded-t-2xl bg-white shadow-2xl sm:max-w-3xl sm:rounded-2xl"
          >
            <div className="sticky top-0 z-10 flex items-start justify-between border-b border-slate-200 bg-white px-5 py-4 sm:px-6">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-50 text-[#223d7b]">
                  <MapPin className="h-5 w-5" />
                </div>
                <div>
                  <h2 id="delivery-address-title" className="font-semibold text-slate-900">
                    Add delivery address
                  </h2>
                  <p className="text-xs text-slate-500">Saved securely to your profile for checkout.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAddressDialogOpen(false)}
                className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                aria-label="Close address form"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <FormProvider {...addressForm}>
              <form onSubmit={addressForm.handleSubmit(handleSaveDeliveryAddress)} className="space-y-5 p-5 sm:p-6">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <p className="mb-2 text-sm font-medium text-slate-800">How will you receive this order?</p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setDeliveryMethod("delivery")}
                      className={`rounded-lg border px-3 py-2 text-sm font-medium transition ${
                        deliveryMethod === "delivery"
                          ? "border-[#223d7b] bg-white text-[#223d7b] shadow-sm"
                          : "border-transparent text-slate-600 hover:bg-white"
                      }`}
                    >
                      Delivery
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeliveryMethod("pickup")}
                      className={`rounded-lg border px-3 py-2 text-sm font-medium transition ${
                        deliveryMethod === "pickup"
                          ? "border-[#223d7b] bg-white text-[#223d7b] shadow-sm"
                          : "border-transparent text-slate-600 hover:bg-white"
                      }`}
                    >
                      Self pickup
                    </button>
                  </div>
                </div>

                {deliveryMethod === "delivery" && (
                  <div className="grid gap-3 rounded-xl border border-blue-100 bg-blue-50/50 p-4 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <p className="text-sm font-medium text-slate-900">Delivery recipient</p>
                      <p className="mt-0.5 text-xs text-slate-600">This name and phone are sent to NCM when the order is placed.</p>
                    </div>
                    <label className="space-y-1.5 text-sm font-medium text-slate-700">
                      <span>Name <span className="text-red-500">*</span></span>
                      <input
                        {...addressForm.register("address.fullName")}
                        placeholder="Recipient name"
                        className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-slate-900 outline-none placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                      />
                    </label>
                    <label className="space-y-1.5 text-sm font-medium text-slate-700">
                      <span>Phone number <span className="text-red-500">*</span></span>
                      <input
                        {...addressForm.register("address.phone")}
                        inputMode="numeric"
                        maxLength={10}
                        placeholder="10-digit phone number"
                        className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-slate-900 outline-none placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                      />
                    </label>
                  </div>
                )}

                <AddressSelector
                  control={addressForm.control}
                  setValue={addressForm.setValue}
                  watch={addressForm.watch}
                  fieldPrefix="address"
                  showTypeSelector={false}
                  showRemoveButton={false}
                />

                <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-4 sm:flex-row sm:justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    className="border-slate-300 bg-white text-slate-700 hover:bg-slate-100 hover:text-slate-950"
                    onClick={() => setIsAddressDialogOpen(false)}
                    disabled={isSavingAddress}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" className="bg-[#223d7b] text-white hover:bg-[#172d5b]" disabled={isSavingAddress}>
                    {isSavingAddress ? "Saving address..." : "Save delivery address"}
                  </Button>
                </div>
              </form>
            </FormProvider>
          </div>
        </div>
      )}
      {isLoading || (product?.variants?.length > 0 && !selectedVariant) ? (
        <main className="min-h-[70vh] bg-slate-50"><PageDetailSkeleton /></main>
      ) : error || !product || isProductOutOfStock ? (
        <main className="flex min-h-[70vh] items-center justify-center bg-white px-4 py-16 text-slate-900 sm:px-6">
          <div className="w-full max-w-2xl text-center">
            <div className="relative mx-auto mb-7 flex h-28 w-28 items-center justify-center rounded-full border border-blue-100 bg-blue-50 shadow-sm">
              <div className="absolute inset-3 rounded-full border border-dashed border-blue-200" />
              <PackageSearch
                className="relative h-12 w-12 text-blue-700"
                strokeWidth={1.7}
              />
            </div>
            <p className="mb-3 text-sm font-bold uppercase tracking-[0.2em] text-blue-700">
              Product unavailable
            </p>
            <h1 className="mb-3 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
              We couldn&apos;t find this product
            </h1>
            <p className="mx-auto max-w-lg text-base leading-7 text-slate-600 sm:text-lg">
              It may have been removed, sold out, or the link may be incorrect.
              Explore our catalog to find something similar.
            </p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <Button
                type="button"
                onClick={() => router.push("/products")}
                className="h-11 bg-blue-700 px-6 text-white shadow-sm hover:bg-blue-800"
              >
                Browse Products <ArrowRight className="h-4 w-4" />
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push("/")}
                className="h-11 border-slate-300 bg-white px-6 text-slate-700 hover:bg-slate-50 hover:text-slate-950"
              >
                <Home className="h-4 w-4" /> Back to Home
              </Button>
            </div>
          </div>
        </main>
      ) : (
        <div className="min-h-screen bg-gray-50 relative">
          {/* Breadcrumb Navigation */}
          <div className="bg-white border-b">
            <div className="max-w-4xl mx-auto px-4 py-2">
              {renderBreadcrumbs()}
            </div>
          </div>

          {/* Main Product Section */}
          <div className="max-w-7xl mx-auto py-6 flex flex-col lg:flex-row gap-6 items-start">
            {/* Left: Product Images - Smaller column */}
            <div className="flex flex-col w-full lg:w-3/4 space-y-4">
              <div className="flex flex-col lg:flex-row gap-6">
                {/* Left: Product Media - 1/3 width */}
                <div className="w-full lg:w-1/3">
                  {/* <div className="bg-white rounded-lg shadow-sm p-4 lg:sticky lg:top-6"> */}

                  <ProductMediaSlider medias={medias} />
                  {/* </div> */}
                </div>

                {/* Right: Product Information - 2/3 width */}
                <div className="w-full lg:w-2/3">
                  <div className="bg-white rounded-lg shadow-sm p-4 space-y-4">
                    {/* Title and Wishlist */}
                    <div className="flex items-start justify-between gap-3">
                      <h1 className="text-2xl font-bold text-gray-900 leading-tight">
                        {product.name}
                      </h1>
                      <div className="flex items-center gap-2">
                        {product?.isSecondHand && (
                          <div className="">
                            <span className=" flex items-center px-4 py-2 text-sm font-bold text-amber-900 rounded-full border border-amber-300 ">
                              Second Hand
                            </span>
                          </div>
                        )}
                        {user && (
                          <button
                            onClick={
                              isInWishlist
                                ? handleRemoveFromWishlist
                                : handleAddToWishlist
                            }
                            className={`p-2 rounded-full transition-colors shrink-0 ${
                              isInWishlist
                                ? "bg-red-50 text-red-500 hover:bg-red-100"
                                : "bg-gray-50 text-gray-400 hover:bg-gray-100 hover:text-red-500"
                            }`}
                          >
                            <Heart
                              className={`w-6 h-6 ${isInWishlist ? "fill-current" : ""}`}
                            />
                          </button>
                        )}

                        {/* share button */}
                        <button
                          alt="Share Product"
                          onClick={async () => {
                            try {
                              await navigator.share({
                                title: product.name,
                                text: `Check out this product!\n\n${product.shortDescription}\nPrice: NPR ${product.price}`,
                                url: window.location.href,
                              });
                            } catch (err) {
                              console.log(
                                "Share canceled or not supported",
                                err,
                              );
                            }
                          }}
                          className="p-2 rounded-full transition-colors shrink-0 
                          bg-gray-50 text-gray-400 hover:bg-gray-100 hover:text-red-500"
                        >
                          <FaShare
                            className={`w-6 h-6 ${isInWishlist ? "fill-current" : ""}`}
                          />
                        </button>
                      </div>
                    </div>

                    {/* Rating */}
                    <div className="flex items-center gap-4">
                      <div className="flex items-center bg-blue-50 px-2 py-0.5 rounded-full text-sm">
                        <Star className="w-4 h-4 text-yellow-400 fill-current" />
                        <span className="ml-1 font-medium text-gray-900">
                          {product.rating?.averageRating?.toFixed(1) || "0.0"}
                        </span>
                      </div>
                      <span className="text-sm text-gray-600">
                        ({product.rating?.totalRating || 0} reviews)
                      </span>
                    </div>

                    {/* Variant Info */}
                    <div>
                      <p className="text-sm font-medium text-gray-700">
                        {selectedVariant?.name || product.name}
                      </p>
                      {selectedVariant?.type && (
                        <p className="text-xs text-gray-500">
                          Type: {selectedVariant.type}
                        </p>
                      )}
                    </div>

                    {/* Price */}
                    <div className="space-y-2">
                      <div className="flex items-center gap-3">
                        <div className="text-xl font-bold text-gray-900">
                          Rs.{" "}
                          {selectedVariant?.price?.toLocaleString() ||
                            product.price?.toLocaleString()}
                        </div>
                        {product.originalPrice &&
                          product.originalPrice >
                            (selectedVariant?.price ?? product.price ?? 0) && (
                            <span className="text-sm text-gray-500 line-through">
                              Rs. {product.originalPrice.toLocaleString()}
                            </span>
                          )}
                      </div>
                      {product.discountPercentage && (
                        <Badge className="bg-red-100 text-red-800">
                          {product.discountPercentage}% OFF
                        </Badge>
                      )}
                      <p className="text-sm text-gray-600">
                        Price per unit: Rs.{" "}
                        {selectedVariant?.price?.toLocaleString() ||
                          product.price?.toLocaleString()}
                      </p>
                    </div>

                    {/* Availability */}
                    <div className="flex items-center gap-2">
                      <div
                        className={`w-3 h-3 rounded-full ${(selectedVariant ? selectedVariant.quantity || 0 : product.quantity || 0) > 0 ? "bg-green-500" : "bg-red-500"}`}
                      ></div>
                      <span
                        className={`font-medium ${(selectedVariant ? selectedVariant.quantity || 0 : product.quantity || 0) > 0 ? "text-green-600" : "text-red-600"}`}
                      >
                        {(selectedVariant
                          ? selectedVariant.quantity || 0
                          : product.quantity || 0) > 0
                          ? "In Stock"
                          : "Out of Stock"}
                      </span>
                      <span className="text-gray-500">
                        (
                        {selectedVariant
                          ? selectedVariant.quantity || 0
                          : product.quantity || 0}{" "}
                        available)
                      </span>
                    </div>

                    {/* Quantity Selector */}
                    <div className="space-y-2 text-gray-800">
                      <label
                        htmlFor="quantity-input"
                        className={`font-medium ${(selectedVariant?.quantity || product.quantity || 0) === 0 ? "text-gray-400" : "text-gray-900"}`}
                      >
                        Quantity
                      </label>
                      <div className="flex items-center gap-3">
                        <div
                          className={`flex items-center border rounded-lg ${(selectedVariant?.quantity || product.quantity || 0) === 0 ? "border-gray-200 bg-gray-50" : "border-gray-300"}`}
                        >
                          <button
                            onClick={() =>
                              setQuantity(
                                Math.max(
                                  product.minimumOrderQuantity || 1,
                                  quantity - 1,
                                ),
                              )
                            }
                            className={`p-2 transition-colors ${(selectedVariant?.quantity || product.quantity || 0) === 0 ? "cursor-not-allowed text-gray-300" : "hover:bg-gray-50"}`}
                            disabled={
                              (selectedVariant?.quantity ||
                                product.quantity ||
                                0) === 0 ||
                              quantity <= (product.minimumOrderQuantity || 1)
                            }
                            aria-label="Decrease quantity"
                          >
                            <Minus className="w-4 h-4" />
                          </button>
                          <input
                            id="quantity-input"
                            type="number"
                            value={quantity}
                            onChange={(e) => {
                              const val =
                                parseInt(e.target.value) ||
                                product.minimumOrderQuantity ||
                                1;
                              setQuantity(
                                Math.max(
                                  product.minimumOrderQuantity || 1,
                                  Math.min(
                                    selectedVariant?.quantity || 999,
                                    val,
                                  ),
                                ),
                              );
                            }}
                            className={`w-16 text-center py-2 border-0 focus:ring-0 ${(selectedVariant?.quantity || product.quantity || 0) === 0 ? "bg-gray-50 text-gray-400 cursor-not-allowed" : ""}`}
                            min={product.minimumOrderQuantity || 1}
                            max={selectedVariant?.quantity || 999}
                            disabled={
                              (selectedVariant?.quantity ||
                                product.quantity ||
                                0) === 0
                            }
                            aria-label="Product quantity"
                          />
                          <button
                            onClick={() =>
                              setQuantity(
                                Math.min(
                                  selectedVariant?.quantity || 999,
                                  quantity + 1,
                                ),
                              )
                            }
                            className={`p-2 transition-colors ${(selectedVariant?.quantity || product.quantity || 0) === 0 ? "cursor-not-allowed text-gray-300" : "hover:bg-gray-50"}`}
                            disabled={
                              (selectedVariant?.quantity ||
                                product.quantity ||
                                0) === 0 ||
                              quantity >= (selectedVariant?.quantity || 999)
                            }
                            aria-label="Increase quantity"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        </div>
                        <span
                          className={`text-sm ${(selectedVariant?.quantity || product.quantity || 0) === 0 ? "text-gray-400" : "text-gray-500"}`}
                        >
                          Min order: {product.minimumOrderQuantity || 1}
                        </span>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="grid grid-cols-2 gap-3 pt-2">
                      <AddToCartButton
                        productId={product.id}
                        variantId={selectedVariant?.id || null}
                        className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-6 rounded-lg disabled:bg-gray-400 disabled:hover:bg-gray-400 disabled:cursor-not-allowed"
                        disabled={
                          !selectedVariant && product.variants?.length > 0
                        }
                        title={
                          !selectedVariant && product.variants?.length > 0
                            ? "Please select a variant"
                            : ""
                        }
                        availableQuantity={
                          selectedVariant
                            ? selectedVariant.quantity || 0
                            : product.quantity || 0
                        }
                      />
                      <Button
                        onClick={handleBuyNow}
                        disabled={
                          (selectedVariant?.quantity ||
                            product.quantity ||
                            0) === 0
                        }
                        className="bg-orange-500 hover:bg-orange-600 disabled:bg-gray-400 disabled:cursor-not-allowed text-white font-semibold py-3 px-6 rounded-lg"
                      >
                        Buy Now
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
              {product?.variants?.length > 1 && (
                <div className="space-y-3 variants-container">
                  <div className="flex items-center justify-between p-4">
                    <h3 className="font-medium text-gray-900">
                      Available Variants
                    </h3>
                    <div className="flex items-center space-x-1">
                      <button
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          scrollToVariant("left");
                        }}
                        className="p-1.5 rounded-full hover:bg-gray-100 text-gray-600 hover:text-gray-900 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        aria-label="Previous variant"
                        disabled={
                          selectedVariant?.id === product?.variants?.[0]?.id
                        }
                      >
                        <ChevronLeft className="w-5 h-4" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          scrollToVariant("right");
                        }}
                        className="p-1.5 rounded-full hover:bg-gray-100 text-gray-600 hover:text-gray-900 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        aria-label="Next variant"
                        disabled={
                          selectedVariant?.id ===
                          product?.variants?.[product?.variants?.length - 1]?.id
                        }
                      >
                        <ChevronRight className="w-5 h-4" />
                      </button>
                    </div>
                  </div>
                  <div className="relative variants-container p-4">
                    <div className="variants-scroll flex space-x-3 pb-1 -mx-1 px-1 overflow-x-auto scroll-smooth snap-x snap-mandatory scrollbar-hide">
                      {product.variants.map((variant, index) => (
                        <div
                          key={variant.id}
                          data-variant-id={variant.id}
                          className={`shrink-0 w-24 snap-start variant-item ${
                            index < 2 ? "" : " -right-of-visible"
                          } ${index >= product.variants.length - 2 ? " -left-of-visible" : ""}`}
                        >
                          <button
                            className={`w-full h-full text-center border-2 rounded-lg p-1.5 transition-all ${
                              selectedVariant?.id === variant.id
                                ? "border-blue-500 bg-blue-50 shadow-sm"
                                : "border-gray-200 hover:border-gray-300"
                            }`}
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              // Force update the selected variant
                              const newVariant = product.variants.find(
                                (v) => v.id === variant.id,
                              );
                              if (newVariant) {
                                setSelectedVariant(newVariant);
                              }
                            }}
                          >
                            <div className="relative aspect-square w-full mb-1.5 overflow-hidden rounded bg-gray-50">
                              <Image
                                src={
                                  variant.medias?.[0]?.url ||
                                  "/assets/default.png"
                                }
                                alt={variant.name}
                                className="w-full h-full object-cover"
                                fill
                                sizes="80px"
                              />
                            </div>
                            <p className="text-xs font-medium text-gray-900 truncate px-0.5">
                              {variant.name}
                            </p>
                            <p className="text-xs text-gray-600">
                              Rs. {variant.price?.toLocaleString()}
                            </p>
                          </button>
                        </div>
                      ))}
                    </div>
                    <div className="absolute inset-x-0 bottom-0 h-4 bg-linear-to-t from-white to-transparent pointer-events-none" />
                  </div>
                </div>
              )}{" "}
            </div>
            {/* Right Sidebar */}
            <div className="w-full lg:w-1/4 space-y-6">
              {/* Delivery Options */}
              <div className="bg-white rounded-lg shadow-sm p-4">
                <h3 className="font-semibold text-gray-800 mb-3">
                  Delivery Options
                </h3>

                {/* Location Section */}
                <div className="relative mb-4" ref={addressPickerRef}>
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-start">
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="h-5 w-5 text-gray-500 mt-0.5 mr-2 shrink-0"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                        />
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                        />
                      </svg>
                      <div>
                        {!user ? (
                          <div className="flex flex-col">
                            <p className="text-sm text-gray-800">
                              Sign in to see your addresses
                            </p>
                            <button
                              onClick={() => openAuthModal("login")}
                              className="text-blue-600 text-sm font-medium mt-1 hover:text-blue-700 focus:outline-none text-left w-fit cursor-pointer"
                            >
                              Sign in
                            </button>
                          </div>
                        ) : selectedAddress ? (
                          <>
                            <div className="flex items-start">
                              <div>
                                <div className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                                  {selectedAddress.type}
                                </div>
                                <p className="text-sm text-gray-800 mt-0.5">
                                  {selectedAddressDisplay ||
                                    selectedAddress.formattedAddress}
                                </p>
                              </div>
                            </div>
                            <button
                              onClick={() =>
                                setShowLocationDropdown(!showLocationDropdown)
                              }
                              aria-expanded={showLocationDropdown}
                              aria-controls="saved-address-options"
                              className="text-blue-600 text-sm font-medium mt-1 hover:text-blue-700 focus:outline-none text-left"
                            >
                              CHANGE
                            </button>
                          </>
                        ) : (
                          <div className="flex flex-col">
                            <p className="text-sm text-gray-800">
                              No address added yet
                            </p>
                            <button
                              onClick={handleAddNewAddress}
                              className="text-blue-600 text-sm font-medium mt-1 hover:text-blue-700 focus:outline-none text-left"
                            >
                              + Add address
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {showLocationDropdown && user?.addresses?.length > 0 && (
                    <div
                      id="saved-address-options"
                      role="radiogroup"
                      aria-label="Select a saved delivery address"
                      className="mt-3 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg"
                    >
                      <div className="max-h-64 overflow-y-auto p-1.5">
                        {user.addresses.map((address, index) => {
                          const isSelected =
                            getAddressId(selectedAddress) === getAddressId(address);
                          const addressLabel = address.type
                            ? address.type.charAt(0).toUpperCase() + address.type.slice(1)
                            : "Address";
                          return (
                            <button
                              type="button"
                              role="radio"
                              aria-checked={isSelected}
                              key={getAddressId(address) || index}
                              onClick={() => handleAddressSelect(address)}
                              className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors ${
                                isSelected
                                  ? "bg-blue-50 text-blue-900"
                                  : "text-slate-700 hover:bg-slate-50"
                              }`}
                            >
                              <span
                                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                                  isSelected
                                    ? "border-blue-600"
                                    : "border-slate-300"
                                }`}
                              >
                                {isSelected && (
                                  <span className="h-2.5 w-2.5 rounded-full bg-blue-600" />
                                )}
                              </span>
                              <span className="min-w-0 flex-1 truncate text-sm font-semibold">
                                {addressLabel}
                                {(address.fullName || user?.name) && (
                                  <span className="font-normal text-slate-500">
                                    {` — ${address.fullName || user.name}`}
                                  </span>
                                )}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                      <button
                        type="button"
                        onClick={handleAddNewAddress}
                        className="flex w-full items-center justify-center gap-2 border-t border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-semibold text-blue-700 transition-colors hover:bg-blue-50"
                      >
                        <Plus className="h-4 w-4" /> Add new address
                      </button>
                    </div>
                  )}
                </div>

                {/* Delivery Information */}
                <div className="space-y-3">
                  <div className="flex items-start">
                    <div className="w-2 h-2 bg-blue-500 rounded-full mt-1.5 mr-2"></div>
                    <div>
                      <p className="text-sm font-medium text-gray-800">
                        Standard Delivery
                      </p>
                      <p className="text-xs text-gray-500">
                        Delivery will be done within 14 days.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Return & Warranty */}
              {(product.returnPolicy !== "no return" ||
                product.warrantyText ||
                product.cashOnDeliveryAvailable) && (
                <div className="bg-white rounded-lg shadow-sm p-4">
                  <h3 className="font-semibold text-gray-800 mb-3">
                    Return & Warranty
                  </h3>
                  <ul className="space-y-2 text-sm text-gray-600">
                    {product.returnPolicy !== "no return" && (
                      <li className="flex items-start gap-2">
                        <span className="text-emerald-600">✓</span>
                        <span>
                          {product.returnWindowDays > 0
                            ? `${product.returnWindowDays}-day ${product.returnPolicy}`
                            : product.returnPolicy}
                        </span>
                      </li>
                    )}
                    {product.warrantyText && (
                      <li className="flex items-start gap-2">
                        <span className="text-emerald-600">✓</span>
                        <span>{product.warrantyText}</span>
                      </li>
                    )}
                    {product.cashOnDeliveryAvailable && (
                      <li className="flex items-start gap-2">
                        <span className="text-emerald-600">✓</span>
                        <span>Cash on Delivery available</span>
                      </li>
                    )}
                  </ul>
                </div>
              )}

              {/* Seller Information */}
              <div className="bg-white rounded-lg shadow-sm overflow-hidden text-gray-800">
                <div className="p-4 pb-2 border-b">
                  <h3 className="font-semibold text-gray-800 flex items-center gap-2">
                    <User className="w-4 h-4" />
                    Seller Information
                  </h3>
                </div>
                <div className="p-4">
                  <div className="flex items-start gap-3">
                    <div className="w-12 h-12 bg-gray-100 rounded-full shrink-0 flex items-center justify-center">
                      <span className="text-gray-600 font-medium text-lg">
                        {product.vendor?.vendorName?.charAt(0) || "S"}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className=" font-semibold text-sm truncate">
                        {product.vendor?.vendorName || "Nasa Nepal"}
                      </h3>

                      {/* ...existing code... */}

                      {product.vendor?.createdAt && (
                        <div className="flex items-center gap-1 mt-1 text-xs text-gray-600">
                          <Calendar className="w-3 h-3 shrink-0" />
                          <span>
                            Member since{" "}
                            {new Date(product.vendor.createdAt).getFullYear()}
                          </span>
                        </div>
                      )}

                      {product.vendor?.status && (
                        <Badge
                          variant="outline"
                          className="mt-1.5 text-xs h-5 px-1.5 text-green-600 border-green-600"
                        >
                          {product.vendor.status}
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>

                {/* Seller Ratings */}
                <div className="px-4 pb-4 space-y-2 border-t pt-3">
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-gray-600">
                      Positive Seller Ratings
                    </span>
                    <span className="text-sm font-medium">95%</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-gray-600">Ship on Time</span>
                    <span className="text-sm font-medium">100%</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-gray-600">
                      Chat Response Rate
                    </span>
                    <span className="text-sm text-gray-400">
                      Not enough data
                    </span>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-col space-y-2 pt-2">
                  <a
                    href="https://wa.me/9779805688009"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bg-green-500 hover:bg-green-600 text-white text-center py-2 px-4 rounded-md text-sm font-medium transition-colors"
                  >
                    Chat
                  </a>
                  <button
                    className="border border-blue-500 text-blue-500 hover:bg-blue-50 py-2 px-4 rounded-md text-sm font-medium transition-colors"
                    onClick={() => {
                      // Log the full vendor object for debugging
                      console.log("Vendor data before navigation:", {
                        vendor: product?.vendor,
                        hasId: !!product?.vendor?.id,
                        has_id: !!product?.vendor?._id,
                        vendorId: product?.vendor?.id || product?.vendor?._id,
                      });

                      // Navigate to vendor's store page with vendor data in state
                      const vendorId =
                        product?.vendor?.id || product?.vendor?._id;
                      if (vendorId) {
                        router.push(`/vendor/${vendorId}`);
                      } else {
                        console.warn(
                          "Vendor ID not found in product data:",
                          product,
                        );
                        toast.error("Vendor information not available");
                      }
                    }}
                  >
                    GO TO STORE
                  </button>
                </div>
              </div>
            </div>
          </div>
          {/* Product Details Tabs */}
          <div className="max-w-7xl mx-auto px-4 mt-12 text-gray-800">
            <div className="bg-white rounded-lg shadow-sm overflow-hidden">
              <Tabs defaultValue="description" className="w-full">
                <div className="border-b border-gray-200">
                  <TabsList className="flex w-full bg-transparent p-0 h-auto">
                    <TabsTrigger
                      value="description"
                      className="flex-1 px-6 py-4 text-base font-medium border-b-2 border-transparent data-[state=active]:border-blue-500 data-[state=active]:text-blue-600 data-[state=active]:bg-transparent rounded-none"
                    >
                      Description
                    </TabsTrigger>
                    <TabsTrigger
                      value="specifications"
                      className="flex-1 px-6 py-4 text-base font-medium border-b-2 border-transparent data-[state=active]:border-blue-500 data-[state=active]:text-blue-600 data-[state=active]:bg-transparent rounded-none"
                    >
                      Specification
                    </TabsTrigger>
                    <TabsTrigger
                      value="reviews"
                      className="flex-1 px-6 py-4 text-base font-medium border-b-2 border-transparent data-[state=active]:border-blue-500 data-[state=active]:text-blue-600 data-[state=active]:bg-transparent rounded-none"
                    >
                      Reviews
                    </TabsTrigger>
                  </TabsList>
                </div>

                <TabsContent value="description" className="p-8">
                  <div className="prose max-w-none">
                    <h3 className="text-xl font-semibold text-gray-900 mb-4">
                      Product Description
                    </h3>
                    <div className="text-gray-700 leading-relaxed space-y-4">
                      {product.description ? (
                        <div
                          dangerouslySetInnerHTML={{
                            __html: product.description,
                          }}
                        />
                      ) : (
                        <p>
                          No detailed description available for this product.
                        </p>
                      )}
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="specifications" className="p-8">
                  <div className="space-y-6">
                    <h3 className="text-xl font-semibold text-gray-900">
                      Product Specifications
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <Card>
                        <CardContent className="p-6">
                          <h4 className="font-semibold text-gray-900 mb-4">
                            General Information
                          </h4>
                          <div className="space-y-3">
                            <div className="flex justify-between py-2 border-b border-gray-100">
                              <span className="font-medium text-gray-700">
                                Brand
                              </span>
                              <span className="text-gray-600">
                                {product.brand?.name || "N/A"}
                              </span>
                            </div>
                            <div className="flex justify-between py-2 border-b border-gray-100">
                              <span className="font-medium text-gray-700">
                                Model
                              </span>
                              <span className="text-gray-600">
                                {product.model || "N/A"}
                              </span>
                            </div>
                            <div className="flex justify-between py-2 border-b border-gray-100">
                              <span className="font-medium text-gray-700">
                                SKU
                              </span>
                              <span className="text-gray-600">
                                {product.sku || "N/A"}
                              </span>
                            </div>
                            <div className="flex justify-between py-2 border-b border-gray-100">
                              <span className="font-medium text-gray-700">
                                Categories
                              </span>
                              <div className="text-gray-600 text-right">
                                {product.category &&
                                product.category.length > 0 ? (
                                  <div className="flex flex-col space-y-1">
                                    {product.category.map((cat, index) => (
                                      <span key={cat.id || index}>
                                        {cat.name}
                                      </span>
                                    ))}
                                  </div>
                                ) : product.subCategory?.[0]?.category?.name ? (
                                  <span>
                                    {product.subCategory[0].category.name}
                                  </span>
                                ) : (
                                  <span>N/A</span>
                                )}
                              </div>
                            </div>
                            <div className="flex justify-between py-2 border-b border-gray-100">
                              <span className="font-medium text-gray-700">
                                Subcategories
                              </span>
                              <div className="text-gray-600 text-right">
                                {product.subCategory &&
                                product.subCategory.length > 0 ? (
                                  <div className="flex flex-col space-y-1">
                                    {product.subCategory.map(
                                      (subCat, index) => (
                                        <span key={subCat.id || index}>
                                          {subCat.name}
                                        </span>
                                      ),
                                    )}
                                  </div>
                                ) : (
                                  <span>N/A</span>
                                )}
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>

                      <Card>
                        <CardContent className="p-6">
                          <h4 className="font-semibold text-gray-900 mb-4">
                            Physical Details
                          </h4>
                          <div className="space-y-3">
                            <div className="flex justify-between py-2 border-b border-gray-100">
                              <span className="font-medium text-gray-700">
                                Dimensions
                              </span>
                              <span className="text-gray-600">
                                {product.dimensions
                                  ? `${product.dimensions.length} × ${product.dimensions.width} × ${product.dimensions.height} cm`
                                  : "N/A"}
                              </span>
                            </div>
                            <div className="flex justify-between py-2 border-b border-gray-100">
                              <span className="font-medium text-gray-700">
                                Weight
                              </span>
                              <span className="text-gray-600">
                                {product.weight
                                  ? `${product.weight} kg`
                                  : "N/A"}
                              </span>
                            </div>
                            <div className="flex justify-between py-2 border-b border-gray-100">
                              <span className="font-medium text-gray-700">
                                Color
                              </span>
                              <span className="text-gray-600">
                                {product.color || "N/A"}
                              </span>
                            </div>
                            <div className="flex justify-between py-2 border-b border-gray-100">
                              <span className="font-medium text-gray-700">
                                Material
                              </span>
                              <span className="text-gray-600">
                                {product.material || "N/A"}
                              </span>
                            </div>
                          </div>
                        </CardContent>
                      </Card>

                      {/* Additional Specifications */}
                      {product.attributes &&
                        Object.keys(product.attributes).length > 0 && (
                          <Card className="md:col-span-2">
                            <CardContent className="p-6">
                              <h4 className="font-semibold text-gray-900 mb-4">
                                Additional Specifications
                              </h4>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-3">
                                {Object.entries(product.attributes).map(
                                  ([key, value]) => (
                                    <div
                                      key={key}
                                      className="flex justify-between py-2 border-b border-gray-100"
                                    >
                                      <span className="font-medium text-gray-700 capitalize">
                                        {key.replace(/([A-Z])/g, " $1")}
                                      </span>
                                      <span className="text-gray-600">
                                        {value}
                                      </span>
                                    </div>
                                  ),
                                )}
                              </div>
                            </CardContent>
                          </Card>
                        )}
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="reviews" className="p-8">
                  {/* Reviews List */}
                  <ReviewSection
                    reviewableId={product.id || product._id}
                    reviewableRating={product.rating}
                    reviewableType="Product"
                  />
                </TabsContent>
              </Tabs>
            </div>
          </div>

          {/* Related Products Section */}
          <div className="max-w-7xl mx-auto px-4 mt-12 pb-12">
            <div className="bg-white rounded-lg shadow-sm p-8">
              {relatedProducts.length > 0 ? (
                <RelatedProductsCarousel
                  products={relatedProducts}
                  currentProductId={resolvedProductId}
                />
              ) : (
                <div className="text-center py-12 text-gray-500">
                  <p className="text-lg">No related products found</p>
                  <p className="text-sm">
                    Check out other products in our catalog
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      <Footer />
    </>
  );
}
