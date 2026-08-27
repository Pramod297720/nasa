import React, { useState } from "react";
import CategoryFilter from "./filters/CategoryFilter";
import PriceFilter from "./filters/PriceFilter";
import RatingFilter from "./filters/RatingFilter";
import ConditionFilter from "./filters/ConditionFilter";
import { ChevronDown, RotateCcw, SlidersHorizontal } from "lucide-react";

const ProductFilterSidebar = ({ filters, onFilterChange }) => {
  const [expandedSections, setExpandedSections] = useState({
    condition: false,
    categories: true,
    price: false,
    rating: false,
  });

  const toggleSection = (section) => {
    setExpandedSections((prev) => ({ ...prev, [section]: !prev[section] }));
  };

  const handleFilterChange = (filterType, value) => {
    // Convert URL-friendly 'second-hand' to backend-friendly 'second_hand'
    const processedValue = filterType === 'condition' && value === 'second-hand' ? 'second_hand' : value;
    onFilterChange({ [filterType]: processedValue });
  };

  const clearAllFilters = () => {
    onFilterChange({
      searchTerm: "",
      categoryId: [],
      subCategoryId: [],
      brandId: [],
      minPrice: "",
      maxPrice: "",
      minRating: 0,
      condition: "all",
      sortField: "createdAt",
      sortOrder: "desc",
    });
  };

  const activeFilterCount = [
    filters.categoryId.length > 0,
    filters.subCategoryId.length > 0,
    filters.brandId.length > 0,
    Boolean(filters.minPrice || filters.maxPrice),
    filters.minRating > 0,
    filters.condition !== "all",
  ].filter(Boolean).length;

  return (
    <div className="w-full space-y-3 pb-4 text-slate-900">
      {/* Header */}
      <div className="rounded-2xl bg-linear-to-br from-slate-900 to-slate-800 p-4 text-white shadow-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-5 w-5" />
            <div>
              <h2 className="text-base font-bold">Filter products</h2>
              <p className="text-xs text-slate-300">
                {activeFilterCount ? `${activeFilterCount} filter${activeFilterCount === 1 ? "" : "s"} active` : "Refine your results"}
              </p>
            </div>
          </div>
          <button
            onClick={clearAllFilters}
            disabled={activeFilterCount === 0}
            className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-1.5 text-xs font-semibold transition hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Clear
          </button>
        </div>
      </div>

      {/* Sort */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="p-4">
          <label className="mb-2 block text-sm font-bold text-slate-800">
            Sort products
          </label>
          <div className="relative">
            <select
              value={`${filters.sortField}-${filters.sortOrder}`}
              onChange={(e) => {
                const [field, order] = e.target.value.split("-");
                onFilterChange({ sortField: field, sortOrder: order });
              }}
              className="w-full appearance-none rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-700 outline-none transition focus:border-amber-500 focus:ring-4 focus:ring-amber-100"
            >
              <option value="createdAt-desc">Newest First</option>
              <option value="createdAt-asc">Oldest First</option>
              <option value="name-asc">Name: A to Z</option>
              <option value="name-desc">Name: Z to A</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
            <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
              <ChevronDown className="w-4 h-4 text-gray-400" />
            </div>
          </div>
        </div>
      </div>

      {/* Condition */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <button
          type="button"
          aria-expanded={expandedSections.condition}
          onClick={() => toggleSection("condition")}
          className="flex w-full items-center justify-between p-4 text-left transition-colors hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-amber-500"
        >
          <span className="text-sm font-semibold text-gray-900 flex items-center gap-2">
            Condition
            <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-full">
              {filters.condition === "all" ? "All" : 
               filters.condition === "second_hand" ? "Second Hand" :
               filters.condition === "new" ? "New" : filters.condition}
            </span>
          </span>
          <ChevronDown
            className={`w-4 h-4 text-gray-400 transition-transform ${
              expandedSections.condition ? "rotate-180" : ""
            }`}
          />
        </button>
        {expandedSections.condition && (
          <div className="p-4 pt-0 border-t border-gray-100">
            <ConditionFilter
              condition={filters.condition}
              onConditionChange={(condition) =>
                handleFilterChange("condition", condition)
              }
            />
          </div>
        )}
      </div>

      {/* Categories */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <button
          type="button"
          aria-expanded={expandedSections.categories}
          onClick={() => toggleSection("categories")}
          className="flex w-full items-center justify-between p-4 text-left transition-colors hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-amber-500"
        >
          <span className="text-sm font-semibold text-gray-900 flex items-center gap-2">
            Categories
            <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-full">
              {filters.categoryId.length > 0
                ? filters.categoryId.length
                : "All"}
            </span>
          </span>
          <ChevronDown
            className={`w-4 h-4 text-gray-400 transition-transform ${
              expandedSections.categories ? "rotate-180" : ""
            }`}
          />
        </button>
        {expandedSections.categories && (
          <div className="p-4 pt-0 border-t border-gray-100">
            <CategoryFilter
              selectedCategories={filters.categoryId}
              selectedSubCategories={filters.subCategoryId}
              onCategoryChange={(categoryId) =>
                handleFilterChange("categoryId", categoryId)
              }
              onSubCategoryChange={(subCategoryId) =>
                handleFilterChange("subCategoryId", subCategoryId)
              }
            />
          </div>
        )}
      </div>

      {/* Price Range */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <button
          type="button"
          aria-expanded={expandedSections.price}
          onClick={() => toggleSection("price")}
          className="flex w-full items-center justify-between p-4 text-left transition-colors hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-amber-500"
        >
          <span className="text-sm font-semibold text-gray-900 flex items-center gap-2">
            Price Range
            <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-full">
              {filters.minPrice || filters.maxPrice ? "Active" : "All"}
            </span>
          </span>
          <ChevronDown
            className={`w-4 h-4 text-gray-400 transition-transform ${
              expandedSections.price ? "rotate-180" : ""
            }`}
          />
        </button>
        {expandedSections.price && (
          <div className="p-4 pt-0 border-t border-gray-100">
            <PriceFilter
              minPrice={filters.minPrice}
              maxPrice={filters.maxPrice}
              onPriceChange={(minPrice, maxPrice) => {
                handleFilterChange("minPrice", minPrice);
                handleFilterChange("maxPrice", maxPrice);
              }}
            />
          </div>
        )}
      </div>

      {/* Rating */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <button
          type="button"
          aria-expanded={expandedSections.rating}
          onClick={() => toggleSection("rating")}
          className="flex w-full items-center justify-between p-4 text-left transition-colors hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-amber-500"
        >
          <span className="text-sm font-semibold text-gray-900 flex items-center gap-2">
            Rating
            <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-full">
              {filters.minRating > 0 ? `${filters.minRating}+` : "All"}
            </span>
          </span>
          <ChevronDown
            className={`w-4 h-4 text-gray-400 transition-transform ${
              expandedSections.rating ? "rotate-180" : ""
            }`}
          />
        </button>
        {expandedSections.rating && (
          <div className="p-4 pt-0 border-t border-gray-100">
            <RatingFilter
              minRating={filters.minRating}
              onRatingChange={(minRating) =>
                handleFilterChange("minRating", minRating)
              }
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default ProductFilterSidebar;
