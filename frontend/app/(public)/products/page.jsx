'use client';

import React, { useState, useEffect, useMemo, useCallback, useRef, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { ChevronRight, Home, X } from 'lucide-react';
import categoryService from '@/lib/services/categoryService';
import subCategoryService from '@/lib/services/subCategoryService';
import ProductFilterSidebar from '@/components/product/ProductFilterSidebar';
import ProductGallery from '@/components/product/ProductGallery';
import ProductDetailHeader from '@/components/product/ProductDetailHeader';
import Footer from '@/components/layout/Footer';

const ProductsPageContent = () => {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Parse URL search params
  const getFiltersFromParams = useCallback(() => {
    const conditionParam = searchParams.get('condition') || 'all';
    // Convert URL-friendly 'second-hand' to backend-friendly 'second_hand'
    const condition = conditionParam === 'second-hand' ? 'second_hand' : conditionParam;
    
    return {
      searchTerm: searchParams.get('searchTerm') || '',
      categoryId: searchParams.get('categoryId') ? searchParams.get('categoryId').split(',') : [],
      subCategoryId: searchParams.get('subCategoryId') ? searchParams.get('subCategoryId').split(',') : [],
      brandId: searchParams.get('brandId') ? searchParams.get('brandId').split(',') : [],
      minPrice: searchParams.get('minPrice') || '',
      maxPrice: searchParams.get('maxPrice') || '',
      minRating: parseInt(searchParams.get('minRating')) || 0,
      condition: condition,
      sortField: searchParams.get('sortField') || 'createdAt',
      sortOrder: searchParams.get('sortOrder') || 'desc',
      page: parseInt(searchParams.get('page')) || 1,
      size: parseInt(searchParams.get('size')) || 12,
    };
  }, [searchParams]);

  const [filters, setFilters] = useState(getFiltersFromParams());
  const internalQueryUpdatesRef = useRef(new Set());

  // Keep the displayed products in sync when navigation changes the URL (for
  // example, when a category is selected from the navbar dropdown).
  useEffect(() => {
    const queryString = searchParams.toString();
    if (internalQueryUpdatesRef.current.delete(queryString)) {
      return;
    }

    const nextFilters = getFiltersFromParams();
    const updateTimer = window.setTimeout(() => {
      setFilters((currentFilters) =>
        JSON.stringify(currentFilters) === JSON.stringify(nextFilters)
          ? currentFilters
          : nextFilters,
      );
    }, 0);
    return () => window.clearTimeout(updateTimer);
  }, [getFiltersFromParams, searchParams]);

  // Fetch categories for breadcrumb
  const { data: categoriesData } = useQuery({
    queryKey: ['categories'],
    queryFn: () =>
      categoryService.getCategories({
        page: 1,
        size: 50,
        searchTerm: '',
        status: 'active',
        sortField: 'createdAt',
        sortOrder: 'desc',
      }),
  });

  // Fetch subcategories for breadcrumb
  const { data: subCategoriesData } = useQuery({
    queryKey: ['subcategories'],
    queryFn: () => subCategoryService.getSubcategoriesByIds([], 1, 100),
  });

  const categories = useMemo(
    () => categoriesData?.data?.categories || categoriesData?.data || [],
    [categoriesData],
  );
  const subCategories = useMemo(
    () =>
      subCategoriesData?.data?.subCategories || subCategoriesData?.data || [],
    [subCategoriesData],
  );

  // Older products may only be associated through a subcategory. Restore the
  // category's subcategory IDs when a category-only URL is opened directly.
  const galleryFilters = useMemo(() => {
    if (filters.categoryId.length !== 1 || filters.subCategoryId.length > 0) {
      return filters;
    }

    const selectedCategoryId = filters.categoryId[0];
    const matchingSubCategoryIds = subCategories
      .filter(
        (sub) =>
          (sub.categoryId || sub.category?.id || sub.category?._id) ===
            selectedCategoryId && sub.status !== 'inactive',
      )
      .map((sub) => sub.id || sub._id)
      .filter(Boolean);

    return matchingSubCategoryIds.length > 0
      ? {
        ...filters,
        subCategoryId: matchingSubCategoryIds,
      }
      : filters;
  }, [filters, subCategories]);

  // Update URL when filters change
  useEffect(() => {
    const params = new URLSearchParams();
    
    Object.entries(filters).forEach(([key, value]) => {
      if (Array.isArray(value)) {
        if (value.length > 0) {
          params.set(key, value.join(','));
        }
      } else if (value !== '' && value !== undefined && value !== null && value !== 0) {
        // Convert backend-friendly 'second_hand' back to URL-friendly 'second-hand'
        const displayValue = key === 'condition' && value === 'second_hand' ? 'second-hand' : value.toString();
        params.set(key, displayValue);
      }
    });

    const queryString = params.toString();
    internalQueryUpdatesRef.current.add(queryString);
    const newUrl = `${window.location.pathname}?${queryString}`;
    router.replace(newUrl);
  }, [filters, router]);

  // Handle filter and sort changes
  const handleFilterChange = (newFilters) => {
    setFilters((prev) => {
      // If only page is being changed, don't reset page
      if (
        Object.keys(newFilters).length === 1 &&
        newFilters.page !== undefined
      ) {
        return { ...prev, ...newFilters };
      }

      // Reset page to 1 when other filters change
      return { ...prev, ...newFilters, page: 1 };
    });
  };

  // Handle pagination
  const handlePageChange = (newPage) => {
    setFilters((prev) => ({
      ...prev,
      page: newPage,
    }));
  };

  // Function to get subcategory IDs for category navigation
  const getSubCategoryIds = async (cat) => {
    try {
      // First check if the category already has subcategories populated
      if (Array.isArray(cat.subCategories) && cat.subCategories.length > 0) {
        return cat.subCategories
          .filter((sc) => sc.status === 'active')
          .map((sc) => sc.id);
      }

      // If not, fetch the category with subcategories from API
      const response = await categoryService.getServiceById(cat.id);
      const categoryWithSubCategories = response;

      if (
        Array.isArray(categoryWithSubCategories.subcategories) &&
        categoryWithSubCategories.subcategories.length > 0
      ) {
        return categoryWithSubCategories.subcategories
          .filter((sc) => sc.status === 'active')
          .map((sc) => sc.id);
      }

      // Fallback to local subCategories if needed
      return subCategories
        .filter((sc) => sc.category?.id === cat.id && sc.status === 'active')
        .map((sc) => sc.id);
    } catch (error) {
      console.error('Error fetching category subcategories:', error);
      // Fallback to local subCategories on error
      return subCategories
        .filter((sc) => sc.category?.id === cat.id && sc.status === 'active')
        .map((sc) => sc.id);
    }
  };

  // Render breadcrumbs
  const renderBreadcrumbs = () => {
    const selectedCategoryId = filters.categoryId?.[0]; // Since only one category can be selected
    const selectedSubCategoryIds = filters.subCategoryId || [];

    const selectedCategory = categories.find(
      (cat) => cat.id === selectedCategoryId
    );
    const selectedSubCategory =
      selectedSubCategoryIds.length === 1
        ? subCategories.find((sub) => sub.id === selectedSubCategoryIds[0])
        : null;

    return (
      <nav className="flex items-center space-x-2 text-sm">
        <Home className="w-4 h-4 text-gray-400" />
        <button
          onClick={() => {
            router.push('/');
          }}
          className="text-gray-500 hover:text-blue-600 transition-colors"
        >
          Home
        </button>

        {selectedCategory && (
          <>
            <ChevronRight className="w-4 h-4 text-gray-400" />
            <button
              onClick={async () => {
                const subCategoryIds =
                  await getSubCategoryIds(selectedCategory);
                const params = new URLSearchParams();
                params.set('categoryId', selectedCategory.id);
                params.set('subCategoryId', subCategoryIds.join(','));
                router.push(`/products?${params.toString()}`);
              }}
              className="text-gray-500 hover:text-blue-600 transition-colors"
            >
              {selectedCategory.name}
            </button>
          </>
        )}

        {selectedSubCategory && (
          <>
            <ChevronRight className="w-4 h-4 text-gray-400" />
            <span className="text-gray-900 font-medium">
              {selectedSubCategory.name}
            </span>
          </>
        )}
      </nav>
    );
  };

  const [showSidebar, setShowSidebar] = useState(false);

  // Clear all filters to default
  const clearAllFilters = () => {
    setFilters({
      searchTerm: '',
      categoryId: [],
      subCategoryId: [],
      brandId: [],
      minPrice: '',
      maxPrice: '',
      minRating: 0,
      condition: 'all',
      sortField: 'createdAt',
      sortOrder: 'desc',
      page: 1,
      size: 12,
    });
  };

  // Prevent background scroll when sidebar is open
  useEffect(() => {
    if (showSidebar) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [showSidebar]);

  return (
    <>
      <ProductDetailHeader />
      <div className="relative flex min-h-screen flex-col">
        {/* Breadcrumb Navigation */}
        <div className="bg-white border-b sticky top-0 z-40">
          <div className="max-w-7xl mx-auto px-3 xs:px-4 sm:px-6 py-2 xs:py-3">
            <div className="flex justify-between items-center">
              {renderBreadcrumbs()}
              {/* Filter button for mobile */}
              <button
                className="md:hidden flex items-center gap-2 bg-blue-600 text-white px-3 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
                onClick={() => setShowSidebar(true)}
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
                </svg>
                Filters
              </button>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex flex-1 relative">
          {/* Mobile Sidebar */}
          {showSidebar && (
            <div className="fixed inset-0 z-50 bg-white md:hidden flex flex-col">
              <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
                  </svg>
                  <h2 className="text-lg font-bold">FILTERS</h2>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={clearAllFilters}
                    className="bg-white/20 hover:bg-white/30 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors duration-200"
                  >
                    Clear all
                  </button>
                  <button
                    onClick={() => setShowSidebar(false)}
                    className="bg-white/20 hover:bg-white/30 p-2 rounded-lg transition-colors duration-200"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
              </div>
              <div className="flex-1 overflow-y-auto bg-gray-50">
                <div className="p-4">
                  <ProductFilterSidebar
                    filters={filters}
                    onFilterChange={handleFilterChange}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Desktop Sidebar */}
          <aside className="hidden h-dvh w-72 shrink-0 overflow-x-hidden overflow-y-scroll overscroll-contain border-r border-slate-200 bg-white text-sm text-slate-900 [scrollbar-width:thin] md:sticky md:top-0 md:block lg:w-80">
            <div className="w-full p-3 sm:p-4">
              <ProductFilterSidebar
                filters={galleryFilters}
                onFilterChange={handleFilterChange}
              />
            </div>
          </aside>

          {/* Product Gallery */}
          <div className="flex-1 bg-gray-50 p-3 xs:p-4 sm:p-6">
            <div className="max-w-7xl mx-auto">
              <ProductGallery
                filters={filters}
                onPageChange={handlePageChange}
                cardMaxWidth={320}
                className="w-full"
              />
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </>
  );
}

const ProductsPage = () => {
  return (
    <Suspense fallback={<div className="flex items-center justify-center min-h-screen">Loading products...</div>}>
      <ProductsPageContent />
    </Suspense>
  );
};

export default ProductsPage;
