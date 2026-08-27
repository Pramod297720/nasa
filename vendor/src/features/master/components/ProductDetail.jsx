import React, { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import productService from "../../../services/productService";
import QuantitySetter from "../../../components/QuantitySetter/QuantitySetter";
import Button from "../../../components/Button/Button";
import { useAuth } from "../../../auth/useAuth";
import { useAuthModalStore } from "../../../stores/useAuthModalStore";
import { FaHeart, FaRegHeart } from "react-icons/fa";
import wishlistService from "../../../services/wishlistService";
import { getPriceDetails } from "../../../utils/priceUtils";

const ProductDetail = ({ productId }) => {
  const { loggedInUser } = useAuth();
  const openModal = useAuthModalStore((state) => state.openModal);

  const [selectedImage, setSelectedImage] = React.useState(null);
  const [selectedVariant, setSelectedVariant] = React.useState(null);

  const {
    data: product,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["product", productId],
    queryFn: async () => {
      const response = await productService.getProductById(productId);
      return response.data;
    },
    refetchOnWindowFocus: true,
    retry: 3,
  });
  const priceDetails = useMemo(
    () => getPriceDetails(selectedVariant || product),
    [selectedVariant, product]
  );

  React.useEffect(() => {
    if (product) {
      if (product.images && product.images.length > 0) {
        setSelectedImage(product.images[0]);
      } else if (product.variants && product.variants.length > 0) {
        const firstVariantWithImages = product.variants.find(
          (v) => v.images && v.images.length > 0
        );
        if (firstVariantWithImages) {
          setSelectedImage(firstVariantWithImages.images[0]);
        } else {
          setSelectedImage(null);
        }
      } else {
        setSelectedImage(null);
      }

      if (product.variants && product.variants.length > 0) {
        const defaultVariantId = product.defaultVariantId;
        const defaultVariant = product.variants.find(
          (v) => v.id === defaultVariantId
        );
        setSelectedVariant(defaultVariant || product.variants[0]);
      }
    }
  }, [product]);

  const allImages = useMemo(() => {
    if (!product) return [];
    const images = product.images?.map((image) => image.url) ?? [];
    const variantImages =
      product.variants?.flatMap((v) => v.images || []) || [];

    return [...images, ...variantImages];
  }, [product]);

  // wishlist logic
  const queryClient = useQueryClient();
  const { data: isInWishlist } = useQuery({
    queryKey: ["isInWishlist", productId],
    queryFn: async () => {
      if (loggedInUser) {
        const response =
          await wishlistService.checkProductInWishlist(productId);
        return response.data.inWishlist;
      } else {
        const response =
          await wishlistService.localCheckProductInWishlist(productId);
        return response;
      }
    },
    refetchOnWindowFocus: true,
    retry: false,
  });

  const handleAddToWishlist = async () => {
    if (!loggedInUser) {
      wishlistService.localAddToWishlist(productId);
    } else {
      const response = await wishlistService.addToWishlist(productId);
    }
    // invalidate isInWishlist
    queryClient.invalidateQueries({
      queryKey: ["isInWishlist", productId],
    });
  };
  const handleRemoveFromWishlist = async () => {
    if (!loggedInUser) {
      wishlistService.localRemoveFromWishlist(productId);
    } else {
      const response = await wishlistService.removeFromWishlist(productId);
    }
    queryClient.invalidateQueries({
      queryKey: ["isInWishlist", productId],
    });
  };

  // cart logic
  const handleAddToCart = () => {
    if (!loggedInUser) {
      openModal("login");
      return;
    }
  };

  const handleBuyNow = () => {
    if (!loggedInUser) {
      openModal("login");
      return;
    }
  };

  if (isLoading) return <div>Loading...</div>;
  if (error) return <div>Error loading product.</div>;
  if (!product) return null;

  return (
    <div className="flex gap-4 p-8">
      <div className="w-1/2 ">
        <img
          src={selectedImage || product?.thumbnailImage}
          alt="Selected product"
          className="w-full h-64 object-contain"
        />
        <div className="flex gap-2 mt-4 flex-wrap">
          {allImages &&
            allImages.map((image, index) => {
              return (
                <button
                  key={`image:${image}-${index}`}
                  onClick={() => setSelectedImage(image)}
                  className={`w-16 h-16 p-0 border ${
                    selectedImage === image
                      ? "border-blue-500"
                      : "border-transparent"
                  }`}
                  style={{ background: "none", border: "none" }}
                >
                  <img
                    src={image}
                    alt={product.name}
                    className="w-full h-full object-cover"
                  />
                </button>
              );
            })}
        </div>
      </div>

      <div className="w-1/2">
        <h2 className="text-xl font-semibold mb-4">{product.name}</h2>
        <div>
          {/* ratings */}
          <div className="flex items-center mb-4 text-xs">
            {[...Array(5)].map((_, i) => (
              <svg
                key={i}
                xmlns="http://www.w3.org/2000/svg"
                fill={
                  product.rating?.averageRating >= i + 1
                    ? "#facc15"
                    : product.rating?.averageRating > i
                      ? "url(#half)"
                      : "#d1d5db"
                }
                viewBox="0 0 24 24"
                stroke="none"
                className="w-5 h-5"
              >
                <defs>
                  <linearGradient id="half">
                    <stop offset="50%" stopColor="#facc15" />
                    <stop offset="50%" stopColor="#d1d5db" />
                  </linearGradient>
                </defs>
                <path d="M12 .587l3.668 7.568 8.332 1.151-6.064 5.857 1.508 8.23L12 18.896l-7.444 4.497 1.508-8.23L0 9.306l8.332-1.151z" />
              </svg>
            ))}
            <span className="ml-2 text-gray-600">
              {product.rating?.averageRating > 0
                ? `${product.rating?.averageRating}/5`
                : "No rating"}
            </span>
          </div>
          {/*wishlist */}
          <button>
            {isInWishlist ? (
              <FaHeart onClick={handleRemoveFromWishlist} />
            ) : (
              <FaRegHeart onClick={handleAddToWishlist} />
            )}
          </button>
        </div>
        {/* brand */}
        <p className="text-gray-600 mb-2 text-sm">
          Store: <span>{product.storeId.name}</span>
        </p>
        {/* price changes based on variants or offer price  */}
        {priceDetails ? (
          <p>
            <span className="text-gray-600 mt-1 text-lg font-semibold">
              Rs. {priceDetails.main}
            </span>
            {priceDetails.original && (
              <>
                <span className="ml-2 text-gray-400 text-sm line-through">
                  Rs. {priceDetails.original}
                </span>
                <span className="bg-green-200 text-green-600 px-2 py-1 rounded-full text-sm font-medium ml-2">
                  {priceDetails.discount}% off
                </span>
              </>
            )}
          </p>
        ) : (
          <p className="text-red-500 text-sm">Price not available</p>
        )}

        <hr className="text-gray-400 my-4" />
        {/* Variants */}
        {product.groupedVariants &&
          Object.keys(product?.groupedVariants).map((key) => (
            <div key={key}>
              <p className="font-semibold">Choose {key}</p>
              <div className="flex gap-2 mt-2">
                {product?.groupedVariants[key].map((variant) => (
                  <button
                    onClick={() => {
                      setSelectedVariant(variant);
                      if (variant.images && variant.images.length > 0) {
                        setSelectedImage(variant.images[0]);
                      }
                    }}
                    key={variant.id}
                    className={`text-gray-600 border border-gray-300 px-2 py-1 rounded cursor-pointer text-sm hover:bg-gray-200 ${selectedVariant?.id === variant.id ? "bg-gray-100 border-gray-600" : ""}`}
                  >
                    {variant.name}
                  </button>
                ))}
              </div>
            </div>
          ))}
        <div className="mt-4 flex justify-start items-center gap-4">
          <QuantitySetter min={1} max={selectedVariant?.quantity} />
          {selectedVariant?.quantity < 10 && (
            <p className="text-sm text-gray-600">
              {selectedVariant?.quantity} stocks left
            </p>
          )}
          {selectedVariant?.quantity === 0 && (
            <p className="text-sm text-gray-600">No stocks left</p>
          )}

          {product?.quantity < 10 && (
            <p className="text-sm text-gray-600">
              {product?.quantity} stocks left
            </p>
          )}
          {product?.quantity === 0 && (
            <p className="text-sm text-gray-600">No stocks left</p>
          )}
        </div>
        <div className="flex gap-2 mt-4">
          {product.isCustomizable && <Button>Request Customization</Button>}
          <Button
            className="mt-2 w-full"
            intent="secondary"
            size="sm"
            onClick={handleAddToCart}
          >
            Add to Cart
          </Button>
          <Button
            className="mt-2 w-full"
            intent="primary"
            size="sm"
            onClick={handleBuyNow}
          >
            Buy Now
          </Button>
        </div>
      </div>
    </div>
  );
};

export default ProductDetail;
