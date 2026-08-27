import React from "react";
import { ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "react-toastify";
import { useQueryClient } from "@tanstack/react-query";

const AddToCartButton = ({ 
  productId, 
  variantId, 
  className = "", 
  disabled = false, 
  title = "",
  availableQuantity = 0
}) => {
  const { isAuthenticated, openAuthModal } = useAuth();
  const queryClient = useQueryClient();

  const isOutOfStock = availableQuantity <= 0;
  const buttonDisabled = disabled || isOutOfStock;
  const buttonTitle = isOutOfStock 
    ? "This item is out of stock" 
    : (title || "Add to Cart");

  const handleAddToCart = async () => {
    if (isOutOfStock) {
      toast.error("This item is currently out of stock.");
      return;
    }

    if (!isAuthenticated) {
      toast.info("Please log in to add items to cart");
      if (openAuthModal) openAuthModal("login");
      return;
    }

    try {
      console.log('Adding to cart:', { productId, variantId });
      
      // Import cartService dynamically to avoid SSR issues
      const cartService = (await import('@/lib/services/cartService')).default;
      const response = await cartService.addToCart(productId, 1, variantId);
      console.log('Add to cart response:', response);
      
      if (Array.isArray(response)) {
        queryClient.setQueryData(["cart"], response);
      }
      queryClient.invalidateQueries({ queryKey: ["cart"] });
      
      toast.success("Product added to cart!");
    } catch (error) {
      console.error("Failed to add to cart:", {
        error,
        response: error.response?.data,
        status: error.response?.status,
        productId,
        variantId
      });
      
      let errorMessage = "Failed to add product to cart.";
      
      if (error.response) {
        if (error.response.status === 400 && error.response.data?.message?.includes("out of stock")) {
          errorMessage = "This item is now out of stock. Please refresh the page for the latest stock information.";
        } else if (error.response.status === 401) {
          errorMessage = "Please log in to add items to cart";
          window.location.href = '/login';
        } else if (error.response.status === 400) {
          errorMessage = error.response.data?.message || "Invalid request. Please try again.";
        } else if (error.response.status === 404) {
          errorMessage = "Product not found. It may have been removed.";
        } else if (error.response.status >= 500) {
          errorMessage = "Server error. Please try again later.";
        }
      } else if (error.request) {
        errorMessage = "No response from server. Please check your connection.";
      }
      
      toast.error(errorMessage);
    }
  };

  return (
    <Button
      variant="outline"
      className={`w-full flex-1 bg-[#d1851b] hover:bg-[#ef961a] text-white font-semibold py-3 px-6 rounded-lg transition-all duration-200 ${
        buttonDisabled ? 'opacity-70 cursor-not-allowed' : ''
      } ${className}`}
      size="lg"
      onClick={handleAddToCart}
      disabled={buttonDisabled}
      title={buttonTitle}
    >
      <ShoppingCart className="w-5 h-5 mr-2" />
      {isOutOfStock ? 'Out of Stock' : 'Add to Cart'}
    </Button>
  );
};

export default AddToCartButton;
