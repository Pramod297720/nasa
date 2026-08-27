'use client';

import React, { useState, useEffect ,Suspense} from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { ChevronRight, Home, X } from 'lucide-react';
import ServiceGallery from '@/components/service/ServiceGallery';
import ServiceFilterSidebar from '@/components/service/ServiceFilterSidebar';
import serviceService from '@/lib/services/serviceService';
import serviceCategoryService from '@/lib/services/serviceCategoryService';
import serviceSubCategoryService from '@/lib/services/serviceSubCategoryService';
import vendorService from '@/lib/services/vendorService';
import ProductDetailHeader from '@/components/product/ProductDetailHeader';
import Footer from '@/components/layout/Footer';
import { FaBars, FaTimes } from 'react-icons/fa';

 function ServicesPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [showSidebar, setShowSidebar] = useState(false);

  // Parse URL search params
  const getFiltersFromParams = () => {
    return {
      searchTerm: searchParams.get('searchTerm') || '',
      serviceCategoryId: searchParams.get('serviceCategoryId') ? searchParams.get('serviceCategoryId').split(',') : [],
      vendorId: searchParams.get('vendorId') ? searchParams.get('vendorId').split(',') : [],
      minPrice: searchParams.get('minPrice') || '',
      maxPrice: searchParams.get('maxPrice') || '',
      minRating: parseInt(searchParams.get('minRating')) || 0,
      pricingUnit: searchParams.get('pricingUnit') || '',
      sortField: searchParams.get('sortField') || 'createdAt',
      sortOrder: searchParams.get('sortOrder') || 'desc',
      page: parseInt(searchParams.get('page')) || 1,
      size: parseInt(searchParams.get('size')) || 12,
    };
  };

  const [filters, setFilters] = useState(getFiltersFromParams());

  // Update URL when filters change
  useEffect(() => {
    const params = new URLSearchParams();
    
    Object.entries(filters).forEach(([key, value]) => {
      if (Array.isArray(value)) {
        if (value.length > 0) {
          params.set(key, value.join(','));
        }
      } else if (value !== '' && value !== undefined && value !== null && value !== 0) {
        params.set(key, value.toString());
      }
    });

    const newUrl = `${window.location.pathname}?${params.toString()}`;
    router.replace(newUrl);
  }, [filters, router]);

  // Fetch service categories and vendors for filters and breadcrumb
  const { data: categoriesData } = useQuery({
    queryKey: ['serviceCategories'],
    queryFn: () => serviceCategoryService.getServiceCategories().then(data => data.data || []),
    staleTime: 10 * 60 * 1000, // 10 minutes
  });

  const { data: vendorsData } = useQuery({
    queryKey: ['vendors'],
    queryFn: () => vendorService.getVendors().then(data => data.data?.vendors || []),
    staleTime: 10 * 60 * 1000, // 10 minutes
  });

  // Render breadcrumbs
  const renderBreadcrumbs = () => {
    const selectedCategoryIds = filters.serviceCategoryId || [];

    const selectedCategories = selectedCategoryIds.map(id => 
      categoriesData?.find(cat => cat._id === id)
    ).filter(Boolean);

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

        <ChevronRight className="w-4 h-4 text-gray-400" />
        <button
          onClick={() => {
            router.push('/services');
          }}
          className="text-gray-500 hover:text-blue-600 transition-colors"
        >
          Services
        </button>

        {selectedCategories.length > 0 && (
          <>
            <ChevronRight className="w-4 h-4 text-gray-400" />
            <span className="text-gray-900 font-medium">
              {selectedCategories.length === 1 
                ? selectedCategories[0].name 
                : `${selectedCategories.length} categories selected`
              }
            </span>
          </>
        )}
      </nav>
    );
  };

  // Handle filter changes
  const handleFilterChange = (newFilters) => {
    setFilters(prev => ({
      ...prev,
      ...newFilters,
      page: 1, // Reset to first page when filters change (except page changes)
    }));
  };

  // Handle page changes
  const handlePageChange = (newPage) => {
    setFilters(prev => ({
      ...prev,
      page: newPage,
    }));
  };

  // Clear all filters to default
  const clearAllFilters = () => {
    setFilters({
      searchTerm: '',
      serviceCategoryId: [],
      vendorId: [],
      minPrice: '',
      maxPrice: '',
      minRating: 0,
      pricingUnit: '',
      sortField: 'createdAt',
      sortOrder: 'desc',
      page: 1,
      size: 12,
    });
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="sticky top-0 z-50 bg-white">
        <ProductDetailHeader />
      </div>
      
      <div className="flex flex-col min-h-screen relative">
        {/* Breadcrumb Navigation */}
        <div className="bg-white border-b sticky top-16 z-40">
          <div className="max-w-7xl mx-auto px-3 xs:px-4 sm:px-6 py-2 xs:py-3">
            <div className="flex justify-between items-center">
              {renderBreadcrumbs()}
              {/* Filter button for mobile */}
              <button
                className="md:hidden flex items-center gap-2 bg-blue-600 text-white px-3 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
                onClick={() => setShowSidebar(!showSidebar)}
              >
                <FaBars className="w-4 h-4" />
                Filters
              </button>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1">
          <div className="container mx-auto px-4 py-6">
            <div className="flex flex-col md:flex-row gap-8">
              {/* Sidebar - Hidden on mobile, shown on desktop */}
              <div className="hidden md:block md:w-80 flex-shrink-0">
                <ServiceFilterSidebar
                  filters={filters}
                  onFilterChange={handleFilterChange}
                  categories={categoriesData}
                  vendors={vendorsData}
                />
              </div>

              {/* Mobile Sidebar Overlay */}
              {showSidebar && (
                <div className="md:hidden fixed inset-0 z-50 bg-black bg-opacity-50">
                  <div className="fixed right-0 top-0 h-full w-80 bg-white shadow-xl">
                    <div className="p-4 border-b flex justify-between items-center">
                      <h3 className="text-lg font-semibold">Filters</h3>
                      <button
                        onClick={() => setShowSidebar(false)}
                        className="p-2 hover:bg-gray-100 rounded-lg"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                    <div className="p-4 overflow-y-auto h-full pb-20">
                      <ServiceFilterSidebar
                        filters={filters}
                        onFilterChange={handleFilterChange}
                        categories={categoriesData}
                        vendors={vendorsData}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Main Content Area */}
              <div className="flex-1">
                <ServiceGallery 
                  filters={filters} 
                  onPageChange={handlePageChange}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<div>Loading services...</div>}>
      <ServicesPage />
    </Suspense>
  );
}
