'use client';

import React from 'react';
import { FaCheck } from 'react-icons/fa';

export default function ServiceSubCategoryFilter({ subCategories, selectedSubCategories, onSubCategoryChange }) {
  const handleSubCategoryToggle = (subCategoryId) => {
    const newSubCategories = selectedSubCategories.includes(subCategoryId)
      ? selectedSubCategories.filter(id => id !== subCategoryId)
      : [...selectedSubCategories, subCategoryId];
    onSubCategoryChange(newSubCategories);
  };

  const clearSelection = () => {
    onSubCategoryChange([]);
  };

  return (
    <div className="space-y-2">
      {selectedSubCategories.length > 0 && (
        <button
          onClick={clearSelection}
          className="text-xs text-blue-600 hover:text-blue-700 mb-2"
        >
          Clear selection
        </button>
      )}
      
      <div className="max-h-48 overflow-y-auto space-y-2">
        {subCategories?.map((subCategory) => (
          <label
            key={subCategory._id}
            className="flex items-center gap-2 cursor-pointer hover:bg-gray-50 p-2 rounded"
          >
            <input
              type="checkbox"
              checked={selectedSubCategories.includes(subCategory._id)}
              onChange={() => handleSubCategoryToggle(subCategory._id)}
              className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
            />
            <span className="text-sm text-gray-700 flex-1">{subCategory.name}</span>
            {selectedSubCategories.includes(subCategory._id) && (
              <FaCheck className="text-blue-600 text-xs" />
            )}
          </label>
        ))}
      </div>
      
      {!subCategories || subCategories.length === 0 && (
        <p className="text-sm text-gray-500 italic">No subcategories available</p>
      )}
    </div>
  );
}
