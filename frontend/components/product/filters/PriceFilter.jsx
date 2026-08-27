import React, { useState, useEffect } from 'react';

const PriceFilter = ({ minPrice, maxPrice, onPriceChange }) => {
  const [localMinPrice, setLocalMinPrice] = useState(minPrice || '');
  const [localMaxPrice, setLocalMaxPrice] = useState(maxPrice || '');

  // Sync with parent props
  useEffect(() => {
    setLocalMinPrice(minPrice || '');
    setLocalMaxPrice(maxPrice || '');
  }, [minPrice, maxPrice]);

  const handleMinPriceChange = (value) => {
    setLocalMinPrice(value);
    onPriceChange(value, localMaxPrice);
  };

  const handleMaxPriceChange = (value) => {
    setLocalMaxPrice(value);
    onPriceChange(localMinPrice, value);
  };

  const handleQuickSelect = (min, max) => {
    setLocalMinPrice(min);
    setLocalMaxPrice(max);
    onPriceChange(min, max);
  };

  const clearPrices = () => {
    setLocalMinPrice('');
    setLocalMaxPrice('');
    onPriceChange('', '');
  };

  const priceRanges = [
    { label: 'Under Rs. 1,000', min: '', max: '1000' },
    { label: 'Rs. 1,000 - Rs. 5,000', min: '1000', max: '5000' },
    { label: 'Rs. 5,000 - Rs. 10,000', min: '5000', max: '10000' },
    { label: 'Rs. 10,000 - Rs. 25,000', min: '10000', max: '25000' },
    { label: 'Rs. 25,000 - Rs. 50,000', min: '25000', max: '50000' },
    { label: 'Over Rs. 50,000', min: '50000', max: '' },
  ];

  return (
    <div className="space-y-3">
      {/* Quick Select */}
      <div className="space-y-2">
        {priceRanges.map((range, index) => {
          const isActive = (localMinPrice === range.min && localMaxPrice === range.max);
          return (
            <button
              key={index}
              onClick={() => handleQuickSelect(range.min, range.max)}
              className={`text-xs text-left w-full p-1 rounded transition-colors ${
                isActive 
                  ? 'text-blue-600 bg-blue-50 font-medium' 
                  : 'text-gray-600 hover:text-blue-600 hover:bg-gray-50'
              }`}
            >
              {range.label}
            </button>
          );
        })}
      </div>

      {/* Custom Range */}
      <div className="space-y-2 pt-2 border-t border-gray-200">
        <div className="flex items-center space-x-2">
          <input
            type="number"
            placeholder="Min"
            value={localMinPrice}
            onChange={(e) => handleMinPriceChange(e.target.value)}
            className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            min="0"
          />
          <span className="text-gray-500 text-sm">-</span>
          <input
            type="number"
            placeholder="Max"
            value={localMaxPrice}
            onChange={(e) => handleMaxPriceChange(e.target.value)}
            className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            min="0"
          />
        </div>
      </div>

      {/* Clear Button */}
      {(localMinPrice || localMaxPrice) && (
        <button
          onClick={clearPrices}
          className="text-xs text-blue-600 hover:text-blue-700 font-medium"
        >
          Clear price filter
        </button>
      )}
    </div>
  );
};

export default PriceFilter;
