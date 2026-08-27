'use client';

import React, { useState } from 'react';
import { FaSearch, FaTimes, FaChevronDown, FaChevronUp, FaFilter } from 'react-icons/fa';
import ServiceCategoryFilter from './filters/ServiceCategoryFilter';
import PriceFilter from '../product/filters/PriceFilter';
import RatingFilter from '../product/filters/RatingFilter';
import SortFilter from '../product/filters/SortFilter';
import PricingUnitFilter from './filters/PricingUnitFilter';

export default function ServiceFilterSidebar({ filters, onFilterChange, categories, vendors }) {
  const [expandedSections, setExpandedSections] = useState({
    search: true,
    category: true,
    price: true,
    rating: true,
    sort: true,
    pricingUnit: true,
  });

  const toggleSection = (section) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  const clearAllFilters = () => {
    onFilterChange({
      searchTerm: "",
      serviceCategoryId: [],
      vendorId: [],
      minPrice: "",
      maxPrice: "",
      minRating: 0,
      pricingUnit: "",
      sortField: "createdAt",
      sortOrder: "desc",
    });
  };

  const hasActiveFilters = 
    filters.searchTerm ||
    filters.serviceCategoryId.length > 0 ||
    filters.vendorId.length > 0 ||
    filters.minPrice ||
    filters.maxPrice ||
    filters.minRating > 0 ||
    filters.pricingUnit;

  return (
    <div className="bg-white rounded-lg shadow-md p-6 sticky top-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <FaFilter className="text-blue-600" />
          <h2 className="text-lg font-semibold text-gray-900">Filters</h2>
        </div>
        {hasActiveFilters && (
          <button
            onClick={clearAllFilters}
            className="text-sm text-red-600 hover:text-red-700 font-medium"
          >
            Clear All
          </button>
        )}
      </div>

      {/* Search - Moved to top */}
      <div className="mb-6">
        <div 
          className="flex items-center justify-between cursor-pointer mb-3"
          onClick={() => toggleSection('search')}
        >
          <span className="text-sm font-semibold text-gray-900 flex items-center gap-2">
            Search
          </span>
          {expandedSections.search ? <FaChevronUp className="text-xs" /> : <FaChevronDown className="text-xs" />}
        </div>
        {expandedSections.search && (
          <div className="relative">
            <input
              type="text"
              placeholder="Search services..."
              value={filters.searchTerm}
              onChange={(e) => onFilterChange({ searchTerm: e.target.value })}
              className="w-full px-4 py-2 pl-10 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
            <FaSearch className="absolute left-3 top-3 text-gray-400 text-sm" />
            {filters.searchTerm && (
              <button
                onClick={() => onFilterChange({ searchTerm: "" })}
                className="absolute right-3 top-3 text-gray-400 hover:text-gray-600"
              >
                <FaTimes className="text-sm" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Service Category */}
      <div className="mb-6">
        <div 
          className="flex items-center justify-between cursor-pointer mb-3"
          onClick={() => toggleSection('category')}
        >
          <span className="text-sm font-semibold text-gray-900 flex items-center gap-2">
            Category
            <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-full">
              {filters.serviceCategoryId.length}
            </span>
          </span>
          {expandedSections.category ? <FaChevronUp className="text-xs" /> : <FaChevronDown className="text-xs" />}
        </div>
        {expandedSections.category && (
          <ServiceCategoryFilter
            categories={categories}
            selectedCategories={filters.serviceCategoryId}
            onCategoryChange={(serviceCategoryId) => onFilterChange({ serviceCategoryId })}
          />
        )}
      </div>

      {/* Pricing Unit */}
      <div className="mb-6">
        <div 
          className="flex items-center justify-between cursor-pointer mb-3"
          onClick={() => toggleSection('pricingUnit')}
        >
          <span className="text-sm font-semibold text-gray-900 flex items-center gap-2">
            Pricing Type
          </span>
          {expandedSections.pricingUnit ? <FaChevronUp className="text-xs" /> : <FaChevronDown className="text-xs" />}
        </div>
        {expandedSections.pricingUnit && (
          <PricingUnitFilter
            pricingUnit={filters.pricingUnit}
            onPricingUnitChange={(pricingUnit) => onFilterChange({ pricingUnit })}
          />
        )}
      </div>

      {/* Price */}
      <div className="mb-6">
        <div 
          className="flex items-center justify-between cursor-pointer mb-3"
          onClick={() => toggleSection('price')}
        >
          <span className="text-sm font-semibold text-gray-900 flex items-center gap-2">
            Price Range
          </span>
          {expandedSections.price ? <FaChevronUp className="text-xs" /> : <FaChevronDown className="text-xs" />}
        </div>
        {expandedSections.price && (
          <PriceFilter
            minPrice={filters.minPrice}
            maxPrice={filters.maxPrice}
            onPriceChange={({ minPrice, maxPrice }) => onFilterChange({ minPrice, maxPrice })}
          />
        )}
      </div>

      {/* Rating */}
      <div className="mb-6">
        <div 
          className="flex items-center justify-between cursor-pointer mb-3"
          onClick={() => toggleSection('rating')}
        >
          <span className="text-sm font-semibold text-gray-900 flex items-center gap-2">
            Minimum Rating
          </span>
          {expandedSections.rating ? <FaChevronUp className="text-xs" /> : <FaChevronDown className="text-xs" />}
        </div>
        {expandedSections.rating && (
          <RatingFilter
            minRating={filters.minRating}
            onRatingChange={(minRating) => onFilterChange({ minRating })}
          />
        )}
      </div>

      {/* Sort */}
      <div className="mb-6">
        <div 
          className="flex items-center justify-between cursor-pointer mb-3"
          onClick={() => toggleSection('sort')}
        >
          <span className="text-sm font-semibold text-gray-900 flex items-center gap-2">
            Sort By
          </span>
          {expandedSections.sort ? <FaChevronUp className="text-xs" /> : <FaChevronDown className="text-xs" />}
        </div>
        {expandedSections.sort && (
          <SortFilter
            sortField={filters.sortField}
            sortOrder={filters.sortOrder}
            onSortChange={({ sortField, sortOrder }) => onFilterChange({ sortField, sortOrder })}
          />
        )}
      </div>
    </div>
  );
}
