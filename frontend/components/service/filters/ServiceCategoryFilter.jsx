'use client';

import React from 'react';
import { FaCheck } from 'react-icons/fa';

export default function ServiceCategoryFilter({ categories, selectedCategories, onCategoryChange }) {
  const handleCategoryToggle = (categoryId) => {
    // Find the actual category ID to use
    const category = categories?.find(cat => (cat._id || cat.id) === categoryId);
    const actualId = category?._id || category?.id || categoryId;
    
    const newCategories = selectedCategories.includes(actualId)
      ? selectedCategories.filter(id => id !== actualId)
      : [...selectedCategories, actualId];
    
    onCategoryChange(newCategories);
  };

  const clearSelection = () => {
    onCategoryChange([]);
  };

  return (
    <div className="space-y-2">
      {selectedCategories.length > 0 && (
        <button
          onClick={clearSelection}
          className="text-xs text-blue-600 hover:text-blue-700 mb-2"
        >
          Clear selection
        </button>
      )}
      
      <div className="max-h-48 overflow-y-auto space-y-2">
        {Array.isArray(categories) && categories.map((category) => {
          const categoryId = category._id || category.id;
          const isSelected = selectedCategories.includes(categoryId);
          
          return (
            <label
              key={categoryId}
              className="flex items-center gap-2 cursor-pointer hover:bg-gray-50 p-2 rounded"
            >
              <input
                type="checkbox"
                checked={isSelected}
                onChange={() => handleCategoryToggle(categoryId)}
                className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
              />
              <span className="text-sm text-gray-700 flex-1">{category.name}</span>
              {isSelected && (
                <FaCheck className="text-blue-600 text-xs" />
              )}
            </label>
          );
        })}
      </div>
      
      {!categories || categories.length === 0 && (
        <p className="text-sm text-gray-500 italic">No categories available</p>
      )}
    </div>
  );
}
