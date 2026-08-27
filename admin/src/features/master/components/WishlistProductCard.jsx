import React, { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import productService from "../../../services/productService";
import QuantitySetter from "../../../components/QuantitySetter/QuantitySetter";
import Button from "../../../components/Button/Button";
import { useAuth } from "../../../auth/useAuth";
import { useAuthModalStore } from "../../../stores/useAuthModalStore";
import { FaHeart, FaRegHeart, FaTrash } from "react-icons/fa";
import wishlistService from "../../../services/wishlistService";
import { getPriceDetails } from "../../../utils/priceUtils";
import { Checkbox } from "antd";

const WishListProductCard = ({ product }) => {
  const { loggedInUser } = useAuth();
  const openModal = useAuthModalStore((state) => state.openModal);

  const [selectedImage, setSelectedImage] = React.useState(null);
  const [selectedVariant, setSelectedVariant] = React.useState(null);

  const priceDetails = useMemo(
    () => getPriceDetails(selectedVariant || product),
    [selectedVariant, product]
  );

  console.log(product);
  // wishlist logic
  const queryClient = useQueryClient();
  const { data: isInWishlist } = useQuery({
    queryKey: ["isInWishlist", product.id],
    queryFn: async () => {
      if (loggedInUser) {
        const response = await wishlistService.checkProductInWishlist(
          product.id
        );
        return response.data.inWishlist;
      } else {
        const response = await wishlistService.localCheckProductInWishlist(
          product.id
        );
        return response;
      }
    },
    refetchOnWindowFocus: true,
    retry: false,
  });

  const handleRemoveFromWishlist = async () => {
    if (!loggedInUser) {
      wishlistService.localRemoveFromWishlist(product.id);
    } else {
      const response = await wishlistService.removeFromWishlist(product.id);
      console.log("Remove from wishlist response: ", response);
    }
    queryClient.invalidateQueries({
      queryKey: ["isInWishlist", product.id],
    });
  };

  // cart logic
  const handleAddToCart = () => {
    if (!loggedInUser) {
      openModal("login");
      return;
    }
  };

  // if (isLoading) return <div>Loading...</div>;
  // if (error) return <div>Error loading product.</div>;
  if (!product) return null;

  return (
    <div className="flex  gap-8 p-4  border border-gray-300 rounded-lg shadow-sm">
      {/* <Checkbox /> */}

      <img
        src={product?.thumbnailImage}
        alt={product.name}
        className="w-32 h-full object-contain"
      />
      <div>
        <div className="flex justify-between items-center mb-2">
          <h2 className="text-base  font-medium ">{product.name}</h2>
          <button
            className="flex items-center gap-2 bg-gray-600 text-white rounded text-xs px-1 py-1 hover:bg-gray-700 transition-colors"
            onClick={handleRemoveFromWishlist}
          >
            <FaTrash className="" />
            <span>Remove</span>
          </button>
        </div>
        {priceDetails ? (
          <div className="flex flex-row gap-2 md:flex-col md:gap-0 md:items-start md:justify-center">
            <span className="text-black text-lg font-semibold">
              Rs. {priceDetails.main}
            </span>
            {priceDetails.original && (
              <p>
                <span className=" text-gray-400 text-sm line-through">
                  Rs. {priceDetails.original}
                </span>
                <span className="ml-2 text-black text-sm font-medium ">
                  {priceDetails.discount}% off
                </span>
              </p>
            )}
            {priceDetails.discount > 0 && (
              <span className=" hidden  md:visible md:block text-green-600 rounded-full text-sm font-medium ">
                Price dropped
              </span>
            )}
          </div>
        ) : (
          <p className="text-red-500 text-sm">Price not available</p>
        )}
        <div className="flex flex-row gap-4 items-center ">
          <QuantitySetter
            className=""
            min={1}
            max={10}
            value={1}
            onChange={(value) => console.log("Quantity changed to: ", value)}
          />
          <Button
            className="w-full"
            intent="secondary"
            size="sm"
            onClick={handleAddToCart}
          >
            Add to Cart
          </Button>
        </div>
      </div>
    </div>
  );
};

export default WishListProductCard;
