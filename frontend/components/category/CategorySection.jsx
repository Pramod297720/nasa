'use client';

import React, { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import categoryService from '@/lib/services/categoryService';
import subCategoryService from '@/lib/services/subCategoryService';
import { ArrowRight } from 'lucide-react';

const CategorySection = () => {
  const router = useRouter();
  const { data: categories, isLoading } = useQuery({
    queryKey: ['categories-home'],
    queryFn: async () => {
      const data = await categoryService.getCategories({
        page: 1,
        size: 5,
        searchTerm: '',
        status: 'active',
        sortField: 'listingOrder',
        sortOrder: 'asc',
      });
      return data.data;
    },
    retry: false,
  });

  const [subCategories, setSubCategories] = useState([]);
  const getCategoryImage = (category) => {
    const isSensitiveCategory = /adult\s*toy|adult.*accessor/i.test(category?.name || '');
    return isSensitiveCategory ? '/assets/default.png' : category?.image?.url || '/assets/default.png';
  };

  useEffect(() => {
    subCategoryService.getSubcategoriesByIds()
      .then((res) => {
        setSubCategories(res?.data || []);
      })
      .catch(error => {
        console.error('Failed to fetch subcategories:', error);
        setSubCategories([]);
      });
  }, []);

  if (isLoading) {
    return (
      <div className="container mx-auto px-2 py-3 sm:px-4 lg:px-5">
        <div className="mb-4 space-y-2"><div className="h-7 w-48 animate-pulse rounded bg-slate-200" /><div className="h-4 w-full max-w-xl animate-pulse rounded bg-slate-100" /></div>
        <div className="grid h-[180px] grid-cols-10 grid-rows-4 gap-2 rounded-lg bg-slate-100 p-2 sm:h-[260px] sm:gap-3 sm:p-3 md:h-[320px] lg:h-[400px]">
          <div className="col-span-5 row-span-2 animate-pulse rounded-lg bg-slate-200" /><div className="col-span-3 row-span-2 animate-pulse rounded-lg bg-slate-200" /><div className="col-span-2 row-span-3 animate-pulse rounded-lg bg-slate-200" /><div className="col-span-4 row-span-2 animate-pulse rounded-lg bg-slate-200" /><div className="col-span-4 row-span-2 animate-pulse rounded-lg bg-slate-200" /><div className="col-span-2 row-span-1 animate-pulse rounded-lg bg-slate-200" />
        </div>
      </div>
    );
  }

  // Match CategoryGrid: send all subCategoryIds (active+inactive) for the category
  const getSubCategoryIds = (cat) => {
    if (Array.isArray(cat.subCategories) && cat.subCategories.length > 0) {
      return cat.subCategories.map((sc) => sc.id);
    }
    return subCategories
      .filter((sc) => sc.category?.id === cat.id)
      .map((sc) => sc.id);
  };

  // Sort categories by order property from backend and take only first 5
  const cats = Array.isArray(categories)
    ? categories
        .slice() // avoid mutating original
        .sort((a, b) => {
          // If a.order is missing or 0, push to end
          if (!a.order || a.order === 0) return 1;
          if (!b.order || b.order === 0) return -1;
          return a.order - b.order;
        })
        .slice(0, 5)
    : [];

  // Fallback colors if backgroundColor is not provided
  const getFallbackColor = (index) => {
    const fallbackColors = [
      '#4B9C7C',
      '#C94B4B',
      '#B89B4A',
      '#5A8DDE',
      '#6B6763',
    ];
    return fallbackColors[index % fallbackColors.length];
  };

  const handleCategoryClick = (cat) => {
    const subCategoryIds = getSubCategoryIds(cat);
    const params = new URLSearchParams();
    if (cat.id) {
      params.append('categoryId', cat.id);
    }
    if (subCategoryIds.length > 0) {
      params.append('subCategoryId', subCategoryIds.join(','));
    }
    
    router.push(`/products?${params.toString()}`);
  };

  return (
    <div className="container mx-auto px-2 xs:px-2 sm:px-4 lg:px-5 py-2 xs:py-2 sm:py-3 md:py-4">
      <div className="flex flex-row flex-wrap items-center justify-between mb-2 xs:mb-2 sm:mb-3 md:mb-4 gap-1">
        <div className="flex-1 min-w-0">
          <h2 className="text-base xs:text-lg sm:text-xl md:text-2xl lg:text-3xl xl:text-4xl font-bold mb-0.5 xs:mb-0.5 sm:mb-1 text-black">
            Shop By Category
          </h2>
          <p className="text-gray-600 text-xs xs:text-xs sm:text-sm md:text-base lg:text-lg font-medium">
            Simplify your shopping — explore by category and find your favorites
            faster.
          </p>
        </div>
      </div>

      {/* Category grid - uniform, responsive */}
      <div className="bg-gray-50 p-2 xs:p-2 sm:p-3 md:p-4 lg:p-5 rounded-lg shadow-sm">
        <div className="grid grid-cols-10 grid-rows-4 gap-2 sm:gap-3 md:gap-4 lg:gap-5 h-[180px] xs:h-[200px] sm:h-[260px] md:h-[320px] lg:h-[400px] xl:h-[440px]">
          {/* First Category - Large Layout */}
          <div
            className="col-span-5 row-span-2 rounded-lg shadow-sm flex items-center cursor-pointer hover:opacity-90 transition-all duration-200 relative overflow-hidden"
            style={{
              backgroundColor: cats[0]?.backgroundColor || getFallbackColor(0),
            }}
            onClick={() => handleCategoryClick(cats[0])}
          >
            <div className="flex flex-col items-center justify-center h-full min-h-[70px] sm:min-h-[90px] md:min-h-[120px]">
              <img
                src={getCategoryImage(cats[0])}
                alt={cats[0]?.name || 'Category'}
                loading="lazy"
                decoding="async"
                width="300"
                height="300"
                className="object-contain h-[100px] xs:h-[130px] sm:h-[170px] md:h-[200px] lg:h-[320px] xl:h-[400px] max-h-full w-auto max-w-[99%] mx-auto mb-2"
                onError={(e) => {
                  e.target.src = '/assets/default.png';
                }}
              />
            </div>
            <div className="text-white text-center">
              <div className="font-bold leading-tight text-center line-clamp-2 break-words min-h-[28px] text-[11px] xs:text-xs sm:text-sm md:text-base lg:text-lg">
                {cats[0]?.name || 'Category'}
              </div>
            </div>
          </div>

          {/* Second Category - Square Layout */}
          <div
            className="col-span-3 row-span-2 rounded-lg shadow-md flex flex-col items-center justify-center cursor-pointer hover:opacity-90 transition relative overflow-hidden"
            style={{
              backgroundColor: cats[1]?.backgroundColor || getFallbackColor(1),
            }}
            onClick={() => handleCategoryClick(cats[1])}
          >
            <img
              src={getCategoryImage(cats[1])}
              alt={cats[1]?.name || 'Category'}
              loading="lazy"
              decoding="async"
              width="200"
              height="200"
              className="object-contain h-[54px] xs:h-[70px] sm:h-[90px] md:h-[110px] lg:h-[130px] max-h-full w-auto max-w-[80%] mx-auto mb-2"
              onError={(e) => {
                e.target.src = '/assets/default.png';
              }}
            />
            <div className="text-center text-white px-0.5 xs:px-1">
              <div className="font-bold leading-tight text-center line-clamp-2 break-words min-h-[28px] text-[11px] xs:text-xs sm:text-sm md:text-base lg:text-lg">
                {cats[1]?.name || 'Category'}
              </div>
            </div>
          </div>

          {/* Third Category - Tall Layout */}
          <div
            className="col-span-2 row-span-3 rounded-lg shadow-md flex flex-col items-center justify-center cursor-pointer hover:opacity-90 transition relative overflow-hidden"
            style={{
              backgroundColor: cats[2]?.backgroundColor || getFallbackColor(2),
            }}
            onClick={() => handleCategoryClick(cats[2])}
          >
            <img
              src={getCategoryImage(cats[2])}
              alt={cats[2]?.name || 'Category'}
              loading="lazy"
              decoding="async"
              width="200"
              height="240"
              className="object-contain h-[54px] xs:h-[70px] sm:h-[90px] md:h-[110px] lg:h-[200px] xl:h-[240px] max-h-full w-auto max-w-[75%] mx-auto mb-2"
              onError={(e) => {
                e.target.src = '/assets/default.png';
              }}
            />
            <div className="text-center text-white w-full px-0.5 xs:px-1 mt-2">
              <div className="font-bold leading-tight text-center line-clamp-2 break-words min-h-[28px] text-[11px] xs:text-xs sm:text-sm md:text-base lg:text-lg">
                {cats[2]?.name || 'Category'}
              </div>
            </div>
          </div>

          {/* Fourth Category - Wide Layout */}
          <div
            className="col-span-4 row-span-2 rounded-lg shadow-md flex items-center cursor-pointer hover:opacity-90 transition relative overflow-hidden"
            style={{
              backgroundColor: cats[3]?.backgroundColor || getFallbackColor(3),
            }}
            onClick={() => handleCategoryClick(cats[3])}
          >
            <div className="flex flex-row items-center justify-center h-full min-h-[70px] sm:min-h-[90px] md:min-h-[120px]">
              <img
                src={getCategoryImage(cats[3])}
                alt={cats[3]?.name || 'Category'}
                loading="lazy"
                decoding="async"
                width="200"
                height="200"
                className="object-contain h-[32px] xs:h-[38px] sm:h-[44px] md:h-[60px] lg:h-[160px] xl:h-[200px] max-h-full w-auto max-w-[75%] sm:max-w-[55%] mx-auto mb-2 sm:mb-0 sm:mr-4"
                onError={(e) => {
                  e.target.src = '/assets/default.png';
                }}
              />
              <div className="text-white text-center">
                <div className="font-bold leading-tight text-center line-clamp-2 break-words min-h-[28px] text-[11px] xs:text-xs sm:text-sm md:text-base lg:text-lg">
                  {cats[3]?.name || 'Category'}
                </div>
              </div>
            </div>
          </div>

          {/* Fifth Category - Wide Layout */}
          <div
            className="col-span-4 row-span-2 rounded-lg shadow-md flex items-center cursor-pointer hover:opacity-90 transition relative overflow-hidden"
            style={{
              backgroundColor: cats[4]?.backgroundColor || getFallbackColor(4),
            }}
            onClick={() => handleCategoryClick(cats[4])}
          >
            <div className="flex flex-col items-center justify-center h-full min-h-[70px] sm:min-h-[90px] md:min-h-[120px]">
              <img
                src={getCategoryImage(cats[4])}
                alt={cats[4]?.name || 'Category'}
                loading="lazy"
                decoding="async"
                width="200"
                height="200"
                className="object-contain h-[32px] xs:h-[38px] sm:h-[44px] md:h-[60px] lg:h-[160px] xl:h-[200px] max-h-full w-auto max-w-[95%] mx-auto"
                onError={(e) => {
                  e.target.src = '/assets/default.png';
                }}
              />
            </div>
            <div className="text-white text-center">
              <div className="font-bold leading-tight text-center line-clamp-2 break-words min-h-[28px] text-[11px] xs:text-xs sm:text-sm md:text-base lg:text-lg">
                {cats[4]?.name || 'Category'}
              </div>
            </div>
          </div>

          {/* Explore More Button */}
          <button
            type="button"
            aria-label="Explore all categories"
            className="col-span-2 row-span-1 min-w-0 w-full h-full flex flex-col items-center justify-center cursor-pointer hover:bg-[#F5A623] hover:text-white transition-all duration-200 relative overflow-hidden bg-gray-50 p-0.5 group min-h-[28px] xs:min-h-[34px] sm:min-h-[50px] md:min-h-[70px] max-w-full border border-gray-300 rounded-md shadow-sm"
            onClick={() => router.push('/categories')}
          >
            <div className="w-full flex items-center justify-center text-[#F5A623] group-hover:text-white text-center space-x-0.5 xs:space-x-1 sm:space-x-2 transition-colors duration-200">
              <span
                className="font-medium leading-tight text-center whitespace-normal break-words w-full min-h-[20px] block max-w-full min-w-0 flex flex-col items-center justify-center"
                style={{ fontSize: 'clamp(8px, 1.2vw, 0.85rem)' }}
              >
                <span className="inline max-[1030px]:inline min-[1031px]:hidden">
                  Explore More Categories
                </span>
                <span className="hidden min-[1031px]:inline">
                  Explore More Categories
                </span>
              </span>
              <ArrowRight className="w-2 h-2 xs:w-3 xs:h-3 sm:w-4 sm:h-4 group-hover:translate-x-0.5 transition-transform duration-200" />
            </div>
          </button>
        </div>
      </div>
    </div>
  );
};

export default CategorySection;
