import React, { useState, useEffect } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import categoryService from '@/lib/services/categoryService';
import subCategoryService from '@/lib/services/subCategoryService';

const CategoryFilter = ({ selectedCategories, selectedSubCategories, onCategoryChange, onSubCategoryChange }) => {
  const [categories, setCategories] = useState([]);
  const [subCategories, setSubCategories] = useState([]);
  const [expandedCategories, setExpandedCategories] = useState(new Set());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        
        // Fetch categories
        const categoriesResponse = await categoryService.getCategories({
          page: 1,
          size: 100,
          status: 'active',
          sortField: 'listingOrder',
          sortOrder: 'asc',
        });
        
        const categoriesData = categoriesResponse?.data || [];
        setCategories(categoriesData);

        // Fetch subcategories
        const subCategoriesResponse = await subCategoryService.getSubcategoriesByIds([], 1, 100);
        const subCategoriesData = subCategoriesResponse?.data || [];
        setSubCategories(subCategoriesData);

        // Auto-expand categories that have selected subcategories
        const expanded = new Set();
        selectedSubCategories.forEach(subCatId => {
          const subCat = subCategoriesData.find(sc => sc.id === subCatId);
          if (subCat?.category?.id) {
            expanded.add(subCat.category.id);
          }
        });
        setExpandedCategories(expanded);
      } catch (error) {
        console.error('Error fetching categories:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const toggleCategory = (categoryId) => {
    const newExpanded = new Set(expandedCategories);
    if (newExpanded.has(categoryId)) {
      newExpanded.delete(categoryId);
    } else {
      newExpanded.add(categoryId);
    }
    setExpandedCategories(newExpanded);
  };

  const handleCategoryChange = (categoryId, isChecked) => {
    if (isChecked) {
      const newCategories = Array.from(new Set([...selectedCategories, categoryId]));
      onCategoryChange(newCategories);
    } else {
      const newCategories = selectedCategories.filter(id => id !== categoryId);
      onCategoryChange(newCategories);
    }
  };

  const handleSubCategoryChange = (subCategoryId, isChecked) => {
    if (isChecked) {
      const newSubCategories = [...selectedSubCategories, subCategoryId];
      onSubCategoryChange(newSubCategories);
    } else {
      const newSubCategories = selectedSubCategories.filter(id => id !== subCategoryId);
      onSubCategoryChange(newSubCategories);
    }
  };

  if (loading) {
    return (
      <div className="space-y-2">
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-3/4"></div>
          <div className="space-y-2 mt-2">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-3 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-h-64 space-y-2 overflow-y-auto overscroll-contain pr-1 text-slate-800">
      {categories.map((category) => {
        const categorySubCats = subCategories.filter(
          sc => sc.category?.id === category.id && sc.status === 'active'
        );
        const isExpanded = expandedCategories.has(category.id);
        const isSelected = selectedCategories.includes(category.id);

        return (
          <div key={category.id} className={`space-y-1 rounded-lg ${isSelected ? 'bg-amber-50' : ''}`}>
            {/* Category with checkbox */}
            <div className="flex items-center space-x-2 rounded-lg px-1 py-0.5 hover:bg-slate-50">
              <input
                type="checkbox"
                checked={isSelected}
                onChange={(e) => handleCategoryChange(category.id, e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-amber-600 focus:ring-amber-500"
              />
              <button
                onClick={() => toggleCategory(category.id)}
                className={`flex flex-1 items-center space-x-1 text-left text-sm transition hover:text-amber-700 ${isSelected ? 'font-semibold text-amber-700' : 'text-slate-700'}`}
              >
                {categorySubCats.length > 0 && (
                  <span className="transition-transform duration-200">
                    {isExpanded ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
                  </span>
                )}
                <span>
                  {category.name}
                </span>
              </button>
            </div>

            {/* Subcategories */}
            {isExpanded && categorySubCats.length > 0 && (
              <div className="ml-6 space-y-1">
                {categorySubCats.map((subCategory) => {
                  const isSelected = selectedSubCategories.includes(subCategory.id);
                  return (
                    <label key={subCategory.id} className="flex cursor-pointer items-center space-x-2 rounded px-1 py-1 hover:bg-slate-50">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={(e) => handleSubCategoryChange(subCategory.id, e.target.checked)}
                        className="w-3 h-3 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                      />
                      <span className={`text-xs ${isSelected ? 'font-semibold text-amber-700' : 'text-slate-600'}`}>
                        {subCategory.name}
                      </span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default CategoryFilter;
