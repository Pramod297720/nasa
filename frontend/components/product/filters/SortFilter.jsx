'use client';

import React from 'react';

export default function SortFilter({ sortField, sortOrder, onSortChange }) {
  const sortOptions = [
    { value: 'createdAt-desc', label: 'Newest First', field: 'createdAt', order: 'desc' },
    { value: 'createdAt-asc', label: 'Oldest First', field: 'createdAt', order: 'asc' },
    { value: 'name-asc', label: 'Name: A to Z', field: 'name', order: 'asc' },
    { value: 'name-desc', label: 'Name: Z to A', field: 'name', order: 'desc' },
    { value: 'price-asc', label: 'Price: Low to High', field: 'price', order: 'asc' },
    { value: 'price-desc', label: 'Price: High to Low', field: 'price', order: 'desc' },
    { value: 'rating-desc', label: 'Highest Rated', field: 'rating.averageRating', order: 'desc' },
    { value: 'rating-asc', label: 'Lowest Rated', field: 'rating.averageRating', order: 'asc' },
  ];

  const currentSortValue = `${sortField}-${sortOrder}`;

  const handleSortChange = (value) => {
    const [field, order] = value.split('-');
    onSortChange({ sortField: field, sortOrder: order });
  };

  return (
    <div className="space-y-2">
      <select
        value={currentSortValue}
        onChange={(e) => handleSortChange(e.target.value)}
        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 appearance-none bg-white"
      >
        {sortOptions.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}
