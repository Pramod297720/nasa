import { useNavigate } from "@tanstack/react-router";
import React from "react";

const ProductCard = ({ product }) => {
  const navigate = useNavigate();

  if (!product) {
    return null; // or a loading state
  }

  return (
    <div
      className="h-80 bg-white shadow-md rounded-lg p-4 hover:shadow-lg transition-shadow duration-300 hover:cursor-pointer
    active:outline-2 active:outline-gray-300 active:bg-gray-50 "
      onClick={() => navigate({ to: `products/${product.id}`, replace: true })}
    >
      <img
        src={
          product.images?.[0]?.url ||
          product.variantIds?.[0]?.images?.[0] ||
          "/default-image.png"
        }
        alt="Product"
        className="w-full h-44 object-cover  rounded-t-lg"
      />
      <h3 className=" mt-2 h-12">{product.name}</h3>
      {product.comparePrice && product.comparePrice !== product.price ? (
        <p>
          <span className="text-gray-600 mt-1 text-lg font-semibold">
            {" "}
            Rs. {product.comparePrice}
          </span>

          <span className="ml-2 text-gray-400 text-sm line-through">
            Rs. {product.price}
          </span>
          <span className="bg-green-200  text-green-600 px-2 py-1 rounded-full text-sm font-medium ml-2">
            {Math.round(
              ((product.price - product.comparePrice) / product.price) * 100
            )}
            % off
          </span>
        </p>
      ) : (
        <p className="text-gray-600 mt-1 text-lg font-semibold">
          Rs. {product.price}
        </p>
      )}
      {/* ratings */}
      <p className="text-gray-500 text-sm mt-1">
        {product.ratings && product.ratings.length > 0
          ? `Rating: ${product.ratings[0].rating} (${product.ratings.length})`
          : "No ratings yet"}
      </p>
    </div>
  );
};

export default ProductCard;
