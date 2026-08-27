"use client";

import React, { useState, useMemo, useEffect } from "react";

import { useAuth } from "@/contexts/AuthContext";
import { useRouter } from "next/navigation";
import { Star, Minus, Plus, ShoppingCart, Heart } from "lucide-react";
import { toast } from "react-toastify";
import { useQueryClient } from "@tanstack/react-query";

function formatPrice(price) {
  if (!price && price !== 0) return "";
  return new Intl.NumberFormat("en-NP", {
    style: "currency",
    currency: "NPR",
    maximumFractionDigits: 0,
  })
    .format(price)
    .replace("NPR", "Rs.");
}

const getProductId = (product) => product?.id || product?._id || "";
const getVariantId = (variant) => variant?.id || variant?._id || null;

const ProductCard = ({
  product,
  smallCard,
  className = "",
  hideWishlistButton = false,
  showBuyNow = false,
}) => {
  const [inWishlist, setInWishlist] = useState(false);
  const router = useRouter();
  const queryClient = useQueryClient();
  const [quantity, setQuantity] = useState(1);
  const { user, isAuthenticated, openAuthModal } = useAuth();

  useEffect(() => {
    let isMounted = true;
    
    async function checkWishlist() {
      if (!product?.id) return;
      
      const wishlistService = (await import("@/lib/services/wishlistService")).default;
      
      if (isAuthenticated && user) {
        try {
          const result = await wishlistService.checkProductInWishlist(product.id);
          if (isMounted) {
            setInWishlist(!!(result?.data?.inWishlist || result?.inWishlist));
          }
        } catch (e) {
          if (isMounted) setInWishlist(false);
        }
      } else {
        const isInLocal = wishlistService.localCheckProductInWishlist(product.id);
        if (isMounted) setInWishlist(isInLocal);
      }
    }
    
    checkWishlist();
    
    const handleWishlistUpdate = () => {
      checkWishlist();
    };
    
    window.addEventListener("wishlistUpdated", handleWishlistUpdate);
    
    return () => {
      isMounted = false;
      window.removeEventListener("wishlistUpdated", handleWishlistUpdate);
    };
  }, [isAuthenticated, product?.id, user]);

  // Move hooks above early return
  // Calculate available quantity (use default variant if exists, otherwise first variant)
  const availableQuantity = useMemo(() => {
    if (!product) return 0;
    if (product.variants && product.variants.length > 0) {
      // Find default variant or fallback to first variant
      const defaultVariant =
        product.variants.find(
          (v) => v.isDefault && Number(v.quantity || 0) > 0,
        ) ||
        product.variants.find((v) => Number(v.quantity || 0) > 0) ||
        product.variants.find((v) => v.isDefault) ||
        product.variants[0];
      return defaultVariant?.quantity || 0;
    }
    // For products without variants, use the product's quantity
    return product.quantity || 0;
  }, [product]);

  // Get the default or first variant for add to cart
  const defaultVariant = useMemo(() => {
    if (!product) return null;
    if (product.variants && product.variants.length > 0) {
      return (
        product.variants.find(
          (v) => v.isDefault && Number(v.quantity || 0) > 0,
        ) ||
        product.variants.find((v) => Number(v.quantity || 0) > 0) ||
        product.variants.find((v) => v.isDefault) ||
        product.variants[0]
      );
    }
    return null;
  }, [product]);

  if (!product) return null;

  const {
    id,
    name,
    price,
    offerPrice,
    comparePrice,
    originalPrice,
    thumbnailImage,
    rating = 0,
  } = product;
  const { url, altText } = thumbnailImage || {};
  const currentPrice = Number(price) || 0;
  const hasOfferPrice = Number(offerPrice) > 0 && Number(offerPrice) < currentPrice;
  const salePrice = hasOfferPrice ? Number(offerPrice) : currentPrice;
  const regularPrice = hasOfferPrice
    ? currentPrice
    : Number(comparePrice ?? originalPrice) || 0;
  const hasDiscount = regularPrice > salePrice;
  const discount = hasDiscount
    ? Math.round(((regularPrice - salePrice) / regularPrice) * 100)
    : 0;

  const isOutOfStock = availableQuantity <= 0;
  const maxQuantity = Math.min(availableQuantity, 10); // Max 10 items or available quantity, whichever is lower

  const productId = id || product?._id;
  const goToDetail = () => router.push(`/product/${productId}`);

  const handleQuantityChange = (newQuantity) => {
    if (newQuantity >= 1 && newQuantity <= maxQuantity) {
      setQuantity(newQuantity);
    } else if (newQuantity > maxQuantity) {
      setQuantity(maxQuantity);
      toast.info(`Maximum ${maxQuantity} items available`);
    }
  };

  const handleAddToCart = async () => {
    if (isOutOfStock) {
      toast.error("This item is out of stock");
      return;
    }

    if (quantity > availableQuantity) {
      toast.error(`Only ${availableQuantity} items available in stock`);
      setQuantity(availableQuantity);
      return;
    }

    if (!isAuthenticated) {
      toast.info("Please login to add items to cart");
      openAuthModal("login");
      return;
    }

    try {
      const cartService = (await import("@/lib/services/cartService")).default;
      const variantId = getVariantId(defaultVariant);
      const productId = getProductId(product);

      if (!productId) {
        toast.error("Product information is not available.");
        return;
      }

      const updatedCart = await cartService.addToCart(productId, quantity, variantId);

      if (Array.isArray(updatedCart)) {
        queryClient.setQueryData(["cart"], updatedCart);
      }
      queryClient.invalidateQueries({ queryKey: ["cart"] });
      toast.success("Product added to cart!");
    } catch (error) {
      console.error("Failed to add to cart:", error);
      toast.error(
        error.response?.data?.message || "Failed to add product to cart.",
      );
    }
  };

  const handleBuyNow = async (e) => {
    e.stopPropagation();
    if (isOutOfStock) return;

    if (!isAuthenticated) {
      toast.info("Please login to proceed to checkout");
      openAuthModal("login");
      return;
    }

    try {
      const cartService = (await import("@/lib/services/cartService")).default;
      const variantId = getVariantId(defaultVariant);
      const productId = getProductId(product);

      if (!productId) {
        toast.error("Product information is not available.");
        return;
      }

      const updatedCart = await cartService.addToCart(productId, quantity, variantId);

      if (Array.isArray(updatedCart)) {
        queryClient.setQueryData(["cart"], updatedCart);
      }
      queryClient.invalidateQueries({ queryKey: ["cart"] });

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

  return (
    <div
      className={`group relative flex min-h-full w-full flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-xl ${smallCard ? "min-h-[390px]" : ""} cursor-pointer ${className}`}
      onClick={goToDetail}
      onKeyDown={(e) => e.key === "Enter" && goToDetail()}
      role="button"
      tabIndex={0}
      aria-label={`View details for ${name}`}
    >
      {/* Discount Badge */}
      {discount > 0 && (
        <div
          className="absolute top-3 left-3 bg-linear-to-r from-red-500 to-red-600 text-white text-xs font-bold px-3 py-1.5 rounded-full z-10 shadow-lg"
          onClick={(e) => e.stopPropagation()}
        >
          {discount}% OFF
        </div>
      )}

      {/* Wishlist Button */}
      {!hideWishlistButton && isAuthenticated && (
        <button
          className={`absolute top-3 right-3 bg-white/90 backdrop-blur-sm p-2 rounded-full shadow-md opacity-0 group-hover:opacity-100 transition-opacity duration-200 z-10 hover:bg-white hover:shadow-lg ${inWishlist ? "border border-red-500" : ""}`}
          onClick={async (e) => {
            e.stopPropagation();
            if (!isAuthenticated) {
              toast.info("Please login to add to wishlist");
              if (openAuthModal) openAuthModal("login");
              return;
            }
            try {
              const wishlistService = (
                await import("@/lib/services/wishlistService")
              ).default;
              if (inWishlist) {
                await wishlistService.removeFromWishlist(product.id);
                setInWishlist(false);
                toast.info("Product removed from wishlist!");
              } else {
                await wishlistService.addToWishlist(product.id);
                setInWishlist(true);
                toast.success("Product added to wishlist!");
              }
            } catch (error) {
              console.error("Failed to update wishlist:", error);
              toast.error(
                error.response?.data?.message || "Failed to update wishlist.",
              );
            }
          }}
        >
          <Heart
            className={`w-4 h-4 transition-colors ${inWishlist ? "text-red-500 fill-red-500" : "text-gray-400"}`}
          />
        </button>
      )}

      {/* Product Image */}
      <div className="relative flex h-32 w-full shrink-0 items-center justify-center overflow-hidden border-b border-slate-100 bg-linear-to-br from-white to-slate-50 p-2 sm:h-40 sm:p-3">
        <div className="w-full h-full flex items-center justify-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={url || "/placeholder-product.png"}
            alt={altText || name}
            loading="lazy"
            decoding="async"
            className="h-full w-full rounded-lg object-contain transition-transform duration-500 ease-out group-hover:scale-105"
          />
        </div>
        {/* Overlay on hover */}
        <div className="absolute inset-0 bg-linear-to-t from-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
      </div>

      {/* Product Info */}
      <div
        className="flex flex-1 cursor-pointer flex-col p-2.5 sm:p-4"
        onClick={goToDetail}
      >
        <h3 className="mb-1 line-clamp-2 min-h-[32px] text-xs font-semibold text-gray-900 transition-colors group-hover:text-blue-600 sm:text-sm sm:min-h-[36px]">
          {name}
        </h3>

        {/* Star Rating */}
        <div className="mb-1.5 flex items-center">
          <div className="flex items-center">
            {[1, 2, 3, 4, 5].map((star) => (
              <Star
                key={star}
                className={`w-3 h-3 sm:w-4 sm:h-4 ${star <= Math.round(Number(rating) || 0) ? "fill-yellow-400 text-yellow-400" : "text-gray-300"}`}
              />
            ))}
          </div>
          <span className="ml-2 text-xs sm:text-sm text-gray-600">
            {(() => {
              const ratingValue = Number(rating);
              return !isNaN(ratingValue) && ratingValue >= 0
                ? `(${ratingValue.toFixed(1)})`
                : "(0.0)";
            })()}
          </span>
        </div>
        <div>
          <div
            className={`flex ${smallCard ? "flex-col gap-0.5" : "items-baseline gap-1.5 flex-wrap"}`}
          >
            <span
              className={`font-bold text-green-600 ${smallCard ? "text-sm" : "text-base sm:text-lg"}`}
            >
              {formatPrice(salePrice)}
            </span>
            {hasDiscount ? (
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-500 line-through">
                  {formatPrice(regularPrice)}
                </span>
                {!smallCard && (
                  <span className="text-xs text-green-600">
                    Save {formatPrice(regularPrice - salePrice)}
                  </span>
                )}
              </div>
            ) : null}
          </div>
        </div>

        {/* Quantity and Add to Cart */}
        <div className="mt-2 flex min-h-10 shrink-0 items-end" onClick={(e) => e.stopPropagation()}>
          {!isOutOfStock ? (
              <div className={`mt-auto w-full gap-2 ${smallCard ? "grid grid-cols-2 rounded-xl border border-slate-200 bg-slate-50 p-2" : "flex flex-nowrap items-center justify-between"}`}>
                <div className={`${smallCard && showBuyNow ? "hidden" : smallCard ? "col-span-2 row-start-1 justify-self-center" : ""} flex w-fit shrink-0 items-center overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm`}>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleQuantityChange(quantity - 1);
                    }}
                    disabled={quantity <= 1}
                    className={`flex h-9 w-8 items-center justify-center transition-colors ${
                      quantity <= 1
                        ? "bg-gray-50 text-gray-300 cursor-not-allowed"
                        : "bg-gray-50 hover:bg-gray-100 active:bg-gray-200 text-gray-600"
                    }`}
                    aria-label="Decrease quantity"
                  >
                    <Minus className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                  </button>
                  <span className="flex h-9 min-w-8 items-center justify-center border-l border-r border-slate-200 bg-white px-1 text-center text-xs font-bold text-slate-800">
                    {quantity}
                  </span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleQuantityChange(quantity + 1);
                    }}
                    disabled={quantity >= availableQuantity}
                    className={`flex h-9 w-8 items-center justify-center transition-colors ${
                      quantity >= availableQuantity
                        ? "bg-gray-50 text-gray-300 cursor-not-allowed"
                        : "bg-gray-50 hover:bg-gray-100 active:bg-gray-200 text-gray-600"
                    }`}
                    aria-label="Increase quantity"
                  >
                    <Plus className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                  </button>
                </div>

                {showBuyNow ? (
                  <div className={smallCard ? "contents" : "flex min-w-0 flex-1 items-center justify-end gap-2 sm:w-auto"}>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleAddToCart();
                      }}
                      className={`${smallCard ? "col-start-1 row-start-1 w-full px-2" : "w-full px-2"} flex h-10 min-w-0 items-center justify-center gap-1.5 rounded-lg border border-blue-200 bg-white text-blue-700 shadow-sm transition-all duration-200 hover:border-blue-600 hover:bg-blue-700 hover:text-white`}
                      disabled={isOutOfStock}
                      title="Add to Cart"
                    >
                      <ShoppingCart className="w-3 h-3 sm:w-4 sm:h-4" />
                      <span className="text-[11px] font-semibold sm:text-xs">Cart</span>
                    </button>
                    <button
                      onClick={handleBuyNow}
                      className={`${smallCard ? "col-start-2 row-start-1" : ""} flex h-10 w-full min-w-0 items-center justify-center whitespace-nowrap rounded-lg bg-gradient-to-r from-blue-700 to-blue-600 px-2 text-xs font-bold text-white shadow-md transition-all duration-200 hover:from-blue-800 hover:to-blue-700 hover:shadow-lg sm:px-3 sm:text-sm`}
                      disabled={isOutOfStock}
                    >
                      Buy Now
                    </button>
                  </div>
                ) : (
                  <div className={smallCard ? "w-full" : "flex justify-end"}>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleAddToCart();
                      }}
                      className={`bg-blue-600 hover:bg-blue-700 text-white p-1.5 sm:p-2 rounded-lg shadow-md hover:shadow-lg transition-all duration-200 flex items-center justify-center group-hover:-translate-y-0.5 ${smallCard ? "w-full py-2" : ""}`}
                      disabled={isOutOfStock}
                      title="Add to Cart"
                    >
                      {smallCard ? (
                        <span className="text-xs font-medium flex items-center gap-2"><ShoppingCart className="w-3.5 h-3.5" /> Add to Cart</span>
                      ) : (
                        <ShoppingCart className="w-4 h-4 sm:w-4 sm:h-4" />
                      )}
                    </button>
                  </div>
                )}
              </div>
          ) : (
            <div className="flex h-14 w-full items-center justify-center rounded-xl border border-slate-200 bg-slate-100 px-4 text-center text-sm font-semibold text-slate-600">
              Out of stock
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProductCard;
