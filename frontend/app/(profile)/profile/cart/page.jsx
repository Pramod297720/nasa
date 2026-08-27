"use client";

import React, { useState, useEffect } from "react";
import cartService from "@/lib/services/cartService";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  FaTrash,
  FaMinus,
  FaPlus,
  FaArrowLeft,
  FaExclamationTriangle,
} from "react-icons/fa";
import { toast } from "react-toastify";
import { useRouter } from "next/navigation";
import ProductDetailHeader from "@/components/product/ProductDetailHeader";
import Footer from "@/components/layout/Footer";

export default function CartPage() {
  const queryClient = useQueryClient();
  const router = useRouter();
  const [isMobile, setIsMobile] = useState(false);
  const [invalidItems, setInvalidItems] = useState([]);
  const [isValidating, setIsValidating] = useState(false);
  const [validationError, setValidationError] = useState(null);
  const [showNoticeModal, setShowNoticeModal] = useState(false);

  const {
    data: cartItems = [],
    isLoading,
    refetch,
    error: cartError,
  } = useQuery({
    queryKey: ["cart"],
    queryFn: cartService.getCart,
    select: (data) =>
      Array.isArray(data) ? data.filter((item) => item?.product?.id) : [],
  });

  const updateCartMutation = useMutation({
    mutationFn: ({ productId, quantity, variantId }) =>
      cartService.updateCartItem(productId, quantity, variantId),
    onMutate: async ({ productId, quantity, variantId }) => {
      await queryClient.cancelQueries({ queryKey: ["cart"] });
      const previousCart = queryClient.getQueryData(["cart"]);
      queryClient.setQueryData(["cart"], (old) =>
        old.map((item) =>
          item.product.id === productId &&
          (variantId ? item.variant?.id === variantId : !item.variant)
            ? { ...item, quantity }
            : item,
        ),
      );
      return { previousCart };
    },
    onError: (err, variables, context) => {
      if (context?.previousCart) {
        queryClient.setQueryData(["cart"], context.previousCart);
      }
      toast.error("Failed to update cart. Please try again.");
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["cart"] });
    },
  });

  const deleteCartItemMutation = useMutation({
    mutationFn: ({ productId, variantId }) =>
      cartService.removeFromCart(productId, variantId),
    onMutate: async ({ productId, variantId }) => {
      queryClient.setQueryData(["cart"], (old) =>
        old?.map((item) =>
          item.product.id === productId &&
          (variantId ? item.variant?.id === variantId : !item.variant)
            ? { ...item, isDeleting: true }
            : item,
        ),
      );
    },
    onSuccess: (_, { productId, variantId }) => {
      queryClient.setQueryData(["cart"], (old) =>
        old?.filter(
          (item) =>
            !(
              item.product.id === productId &&
              (variantId ? item.variant?.id === variantId : !item.variant)
            ),
        ),
      );
      queryClient.invalidateQueries({ queryKey: ["cart"] });
      toast.success("Item removed from cart.");
    },
    onError: () => {
      toast.error("Failed to delete item. Please try again.");
      queryClient.invalidateQueries(["cart"]);
    },
  });

  const handleIncrease = (item) => {
    if (!item?.product?.id) {
      toast.error("Invalid product in cart");
      return;
    }
    updateCartMutation.mutate({
      productId: item.product.id,
      quantity: (item.quantity || 0) + 1,
      variantId: item.variant?.id || null,
    });
  };

  const handleDecrease = (item) => {
    if (!item?.product?.id) {
      toast.error("Invalid product in cart");
      return;
    }
    const newQuantity = (item.quantity || 1) - 1;
    if (newQuantity >= 1) {
      updateCartMutation.mutate({
        productId: item.product.id,
        quantity: newQuantity,
        variantId: item.variant?.id || null,
      });
    }
  };

  const handleRemove = (item) => {
    if (!item?.product?.id) {
      toast.error("Cannot remove invalid cart item");
      return;
    }
    deleteCartItemMutation.mutate({
      productId: item.product.id,
      variantId: item.variant?.id || null,
    });
  };

  const handleClearAll = async () => {
    if (window.confirm("Are you sure you want to clear your cart?")) {
      try {
        await cartService.clearCart();
        queryClient.setQueryData(["cart"], []);
        await refetch();
      } catch (error) {
        console.error("Failed to clear cart:", error);
      }
    }
  };

  useEffect(() => {
    const checkIfMobile = () => setIsMobile(window.innerWidth < 768);
    checkIfMobile();
    window.addEventListener("resize", checkIfMobile);
    return () => window.removeEventListener("resize", checkIfMobile);
  }, []);

  useEffect(() => {
    const validateCartItems = async () => {
      if (cartItems.length === 0) return;

      setIsValidating(true);
      setValidationError(null);
      try {
        const validationResult = await cartService.validateCart();
        if (validationResult?.invalidItems?.length > 0) {
          setInvalidItems(validationResult.invalidItems);
        } else {
          setInvalidItems([]);
        }
      } catch (error) {
        console.error("Cart validation failed:", error);
        setValidationError("Failed to validate cart items");
      } finally {
        setIsValidating(false);
      }
    };

    if (!isLoading && cartItems.length > 0) {
      validateCartItems();
    }
  }, [cartItems.length, isLoading]);

  const isItemInvalid = (item) => {
    return invalidItems.some(
      (invalid) =>
        invalid.productId === item.product.id &&
        (item.variant?.id
          ? invalid.variantId === item.variant.id
          : !invalid.variantId),
    );
  };

  const getInvalidReason = (item) => {
    const invalidItem = invalidItems.find(
      (invalid) =>
        invalid.productId === item.product.id &&
        (item.variant?.id
          ? invalid.variantId === item.variant.id
          : !invalid.variantId),
    );
    return invalidItem?.reason || "Item unavailable";
  };

  const handleOrderPlacement = async () => {
    setIsValidating(true);
    try {
      const validationResult = await cartService.validateCart();
      if (validationResult?.invalidItems?.length > 0) {
        setInvalidItems(validationResult.invalidItems);
        toast.error("Please remove invalid items before placing order");
      } else {
        setInvalidItems([]);
        setShowNoticeModal(true);
      }
    } catch (error) {
      console.error("Order validation failed:", error);
      toast.error("Failed to validate cart. Please try again.");
    } finally {
      setIsValidating(false);
    }
  };

  const proceedToCheckout = () => {
    setShowNoticeModal(false);
    if (typeof window !== "undefined") {
      window.sessionStorage.removeItem("buyNowItem");
    }
    router.push("/order/new");
  };

  const totalAmount = cartItems.reduce((sum, item) => {
    const price = Number(item?.priceAtAddition) || 0;
    const quantity = Number(item?.quantity) || 0;
    return sum + price * quantity;
  }, 0);

  let cartContent;
  if (isLoading) {
    cartContent = (
      <div className="py-12 text-center text-lg text-gray-500">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
        Loading your cart...
      </div>
    );
  } else if (cartError) {
    cartContent = (
      <div className="py-16 text-center bg-red-50 rounded-xl border-2 border-dashed border-red-200">
        <div className="max-w-xs mx-auto">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-2xl text-red-500">!</span>
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            Error loading cart
          </h3>
          <p className="text-gray-600 mb-4">
            We couldn't load your cart. Please try again.
          </p>
          <button
            onClick={() => refetch()}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    );
  } else if (!cartItems || cartItems.length === 0) {
    cartContent = (
      <div className="py-16 text-center bg-gray-50 rounded-xl border-2 border-dashed border-gray-200">
        <div className="max-w-xs mx-auto">
          <img
            src="/assets/empty-cart.svg"
            alt="Empty cart"
            className="w-40 h-40 mx-auto mb-6 opacity-75"
            onError={(e) => {
              e.target.onerror = null;
              e.target.src = "/assets/default.png";
            }}
          />
          <h3 className="text-xl font-semibold text-gray-700 mb-2">
            Your cart is empty
          </h3>
          <p className="text-gray-500 mb-6">
            Looks like you haven't added anything to your cart yet
          </p>
          <button
            onClick={() => router.back()}
            className="flex items-center justify-center gap-2 mx-auto px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-full transition-colors"
          >
            <FaArrowLeft size={14} />
            Continue Shopping
          </button>
        </div>
      </div>
    );
  } else {
    cartContent = (
      <div className="bg-white rounded-xl overflow-hidden border border-gray-100 shadow-sm">
        <div className="p-4 sm:p-6 border-b border-gray-100 flex justify-between items-center">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Your Cart</h2>
            <p className="text-gray-500 text-sm mt-1">
              {cartItems.length} {cartItems.length === 1 ? "item" : "items"} in
              your cart
            </p>
          </div>
          <button
            onClick={handleClearAll}
            className="flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors shadow-sm hover:shadow"
          >
            <FaTrash size={14} className="text-white" />
            Clear Cart
          </button>
        </div>

        {invalidItems.length > 0 && (
          <div className="p-4 bg-red-50 border-b border-red-200">
            <div className="flex items-center gap-2 text-red-700">
              <FaExclamationTriangle size={16} />
              <span className="font-medium">
                You have {invalidItems.length} invalid item(s) in your cart.
                Please remove them to proceed.
              </span>
            </div>
          </div>
        )}

        {validationError && (
          <div className="p-4 bg-amber-50 border-b border-amber-200 text-amber-800 text-sm">
            {validationError}
          </div>
        )}

        <div className="divide-y divide-gray-100">
          {cartItems.map((item, index) => (
            <div
              key={`${item.product.id}-${item.variant?.id || index}`}
              className={`p-4 sm:p-6 transition-colors ${
                isItemInvalid(item)
                  ? "bg-red-50 border-l-4 border-red-500"
                  : "hover:bg-gray-50"
              }`}
            >
              {isItemInvalid(item) && (
                <div className="mb-3 flex items-center gap-2 text-red-600 text-sm">
                  <FaExclamationTriangle size={14} />
                  <span>{getInvalidReason(item)}</span>
                </div>
              )}
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="w-full sm:w-32 flex-shrink-0 bg-gray-50 rounded-lg overflow-hidden">
                  <img
                    src={
                      item.variant?.medias?.[0]?.url ||
                      item.product?.thumbnailImage?.url ||
                      "/assets/default.png"
                    }
                    alt={
                      item.product?.thumbnailImage?.altText ||
                      item.product?.name
                    }
                    className="w-full h-32 sm:h-24 object-contain p-2"
                    onError={(e) => {
                      e.target.onerror = null;
                      e.target.src = "/assets/default.png";
                    }}
                  />
                </div>

                <div className="flex-1">
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <h3 className="font-medium text-gray-900 line-clamp-2">
                        {item.product?.name}
                      </h3>
                      {item.variant ? (
                        <div className="space-y-1">
                          <p className="text-sm text-blue-600">
                            {item.variant.name}
                          </p>
                          <p className="text-xs text-gray-500">
                            {item.variant.variantType}: {""}
                            {item.variant.variantTypeValue}
                          </p>
                        </div>
                      ) : (
                        <p className="text-sm text-gray-500">Standard</p>
                      )}
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (
                          window.confirm(
                            "Are you sure you want to remove this item?",
                          )
                        ) {
                          handleRemove(item);
                        }
                      }}
                      disabled={
                        item.isDeleting || deleteCartItemMutation.isLoading
                      }
                      className={`p-1.5 rounded-full transition-colors ${
                        item.isDeleting
                          ? "opacity-50 cursor-not-allowed bg-gray-100"
                          : "text-red-500 hover:text-white hover:bg-red-500"
                      }`}
                      aria-label="Remove item"
                      title="Remove item"
                    >
                      {item.isDeleting ? (
                        <>
                          <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-red-500 mx-auto"></div>
                          <span className="text-red-500">Removing...</span>
                        </>
                      ) : (
                        <div className="flex items-center gap-1">
                          <FaTrash size={14} />
                          <span>Remove</span>
                        </div>
                      )}
                    </button>
                  </div>

                  <div className="mt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="text-lg font-semibold text-gray-900">
                      Rs. {item.priceAtAddition?.toLocaleString()}
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="inline-flex items-center border border-gray-200 rounded-lg overflow-hidden">
                        <button
                          className={`p-2 text-gray-600 hover:bg-gray-100 ${
                            item.quantity <= 1
                              ? "opacity-50 cursor-not-allowed"
                              : ""
                          }`}
                          onClick={() => handleDecrease(item)}
                          disabled={item.quantity <= 1}
                        >
                          <FaMinus size={12} />
                        </button>
                        <span className="w-8 text-center font-medium select-none">
                          {item.quantity}
                        </span>
                        <button
                          className="p-2 text-gray-600 hover:bg-gray-100"
                          onClick={() => handleIncrease(item)}
                        >
                          <FaPlus size={12} />
                        </button>
                      </div>

                      <div className="sm:hidden font-semibold ml-auto">
                        Rs. {""}
                        {(
                          item.priceAtAddition * item.quantity
                        )?.toLocaleString()}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div
          className={`bg-white border-t border-gray-100 p-4 sm:p-6 ${
            isMobile ? "sticky bottom-0 shadow-lg" : ""
          }`}
        >
          <div className="max-w-md ml-auto">
            <div className="flex justify-between items-center py-2">
              <span className="text-gray-600">
                Subtotal ({cartItems.length} items)
              </span>
              <span className="font-semibold">
                Rs. {totalAmount?.toLocaleString()}
              </span>
            </div>
            <p className="text-sm text-gray-500 mb-4">
              Shipping and taxes calculated at order placement
            </p>
            <div className="space-y-3">
              <button
                className={`w-full font-medium py-3 px-6 rounded-lg transition-all ${
                  invalidItems.length > 0 || isValidating
                    ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                    : "bg-blue-600 hover:bg-blue-700 text-white hover:shadow-lg"
                }`}
                onClick={handleOrderPlacement}
                disabled={invalidItems.length > 0 || isValidating}
              >
                {isValidating ? (
                  <span className="flex items-center justify-center gap-2">
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                    Validating...
                  </span>
                ) : invalidItems.length > 0 ? (
                  "Remove invalid items to place order"
                ) : (
                  "Proceed to Order"
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <ProductDetailHeader />
      <div className="px-4 sm:px-6 py-6 max-w-6xl mx-auto text-gray-800">
        <div className="mb-8">
          <nav className="flex items-center" aria-label="Breadcrumb">
            <ol className="inline-flex items-center space-x-1 md:space-x-2 rtl:space-x-reverse">
              <li className="inline-flex items-center">
                <a
                  href="/"
                  className="inline-flex items-center text-sm font-medium text-gray-700 hover:text-blue-600"
                >
                  Home
                </a>
              </li>
              <li aria-current="page">
                <div className="flex items-center">
                  <svg
                    className="rtl:rotate-180 w-3 h-3 text-gray-400 mx-1"
                    aria-hidden="true"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 6 10"
                  >
                    <path
                      stroke="currentColor"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="m1 9 4-4-4-4"
                    />
                  </svg>
                  <span className="ms-1 text-sm font-medium text-gray-500 md:ms-2">
                    Shopping Cart
                  </span>
                </div>
              </li>
            </ol>
          </nav>
        </div>
        {cartContent}
      </div>

      {/* Important Notice Modal */}
      {showNoticeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-6">
              <div className="flex justify-between items-center mb-5">
                <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                  <FaExclamationTriangle className="text-orange-500" />
                  Important Notice
                </h3>
                <button
                  onClick={() => setShowNoticeModal(false)}
                  className="text-gray-400 hover:text-gray-600 transition-colors"
                  aria-label="Close"
                >
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M6 18L18 6M6 6l12 12"
                    ></path>
                  </svg>
                </button>
              </div>

              <div className="bg-orange-50 border-l-4 border-orange-500 p-4 mb-6 rounded-r-md">
                <p className="text-orange-800 font-medium">
                  We do not support exchange.
                </p>
              </div>

              <p className="text-gray-600 mb-8 leading-relaxed">
                Please check our{" "}
                <a
                  href="/terms"
                  className="text-blue-600 font-medium hover:underline"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Order Terms, Conditions and Policy
                </a>{" "}
                before proceeding with your order.
              </p>

              <div className="flex gap-3 mt-2">
                <button
                  onClick={() => setShowNoticeModal(false)}
                  className="flex-1 px-4 py-2.5 border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Go Back
                </button>
                <button
                  onClick={proceedToCheckout}
                  className="flex-1 px-4 py-2.5 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors shadow-sm"
                >
                  Agree and Proceed
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </>
  );
}
