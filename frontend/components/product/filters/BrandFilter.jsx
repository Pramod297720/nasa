import React, { useState, useEffect } from 'react';
import brandService from '@/lib/services/brandService';

const BrandFilter = ({ selectedBrands, onBrandChange }) => {
  const [brands, setBrands] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchBrands = async () => {
      try {
        setLoading(true);
        const response = await brandService.getBrands({
          page: 1,
          size: 100,
          status: 'active',
          sortField: 'name',
          sortOrder: 'asc',
        });
        
        const brandsData = response?.data || [];
        setBrands(brandsData);
      } catch (error) {
        console.error('Error fetching brands:', error);
        // Fallback to mock data if API fails
        const mockBrands = [
          { id: '1', name: 'Apple' },
          { id: '2', name: 'Samsung' },
          { id: '3', name: 'Nike' },
          { id: '4', name: 'Adidas' },
          { id: '5', name: 'Sony' },
          { id: '6', name: 'LG' },
          { id: '7', name: 'Microsoft' },
          { id: '8', name: 'Dell' },
          { id: '9', name: 'HP' },
          { id: '10', name: 'Canon' },
        ];
        setBrands(mockBrands);
      } finally {
        setLoading(false);
      }
    };

    fetchBrands();
  }, []);

  const handleBrandChange = (brandId, isChecked) => {
    if (isChecked) {
      const newBrands = [...selectedBrands, brandId];
      onBrandChange(newBrands);
    } else {
      const newBrands = selectedBrands.filter(id => id !== brandId);
      onBrandChange(newBrands);
    }
  };

  if (loading) {
    return (
      <div className="space-y-2">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="animate-pulse">
            <div className="h-3 bg-gray-200 rounded"></div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-2 max-h-48 overflow-y-auto">
      {brands.map((brand) => {
        const isSelected = selectedBrands.includes(brand.id);
        return (
          <label key={brand.id} className="flex items-center space-x-2 cursor-pointer hover:bg-gray-50 p-1 rounded">
            <input
              type="checkbox"
              checked={isSelected}
              onChange={(e) => handleBrandChange(brand.id, e.target.checked)}
              className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
            />
            <span className={`text-sm ${isSelected ? 'text-blue-600 font-medium' : 'text-gray-700'}`}>
              {brand.name}
            </span>
          </label>
        );
      })}
    </div>
  );
};

export default BrandFilter;
