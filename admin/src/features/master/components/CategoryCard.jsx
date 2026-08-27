import React from "react";

const CategoryCard = ({ category }) => {
  const fallbackImage = "/assets/default.png";
  const handleImageError = (e) => {
    e.target.onerror = null;
    e.target.src = fallbackImage;
  };
  return (
    <div className="shadow">
      <img
        src={category.image || fallbackImage}
        alt={category.name}
        onError={handleImageError}
        className="w-full h-24 object-contain rounded-t-lg"
      />
      <h3 className="mt-2 h-12 w-full text-center">{category.name}</h3>
    </div>
  );
};
export default CategoryCard;
