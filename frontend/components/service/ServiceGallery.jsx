'use client';

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import serviceService from '@/lib/services/serviceService';
import { FaClock, FaDollarSign, FaStar, FaExternalLinkAlt } from 'react-icons/fa';

function ServiceCard({ service }) {
  const formatPrice = (price, pricingUnit) => {
    if (!price) return 'Price on request';
    if (pricingUnit === 'per_hour') return `Rs ${price}/hour`;
    if (pricingUnit === 'per_day') return `Rs ${price}/day`;
    if (pricingUnit === 'per_project') return `Rs ${price}/project`;
    if (pricingUnit === 'fixed') return `Rs ${price}`;
    return `Rs ${price}`;
  };

  const formatRating = (rating) => {
    if (!rating || rating === 0) return 'New';
    return rating.toFixed(1);
  };

  return (
    <div className="bg-white rounded-lg shadow-md hover:shadow-xl transition-shadow duration-300 p-6 border border-gray-100">
      <div className="flex justify-between items-start mb-4">
        <div className="flex-1">
          <h3 className="text-lg font-semibold text-gray-900 mb-2">{service.name}</h3>
          <p className="text-gray-600 text-sm mb-3 line-clamp-2">{service.description}</p>
        </div>
      </div>

      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <FaStar className="text-yellow-400 text-sm" />
          <span className="text-sm font-medium text-gray-700">
            {formatRating(service.rating?.averageRating)}
          </span>
          {service.rating?.reviewCount > 0 && (
            <span className="text-xs text-gray-500">
              ({service.rating.reviewCount} reviews)
            </span>
          )}
        </div>
        <div className="text-right">
          <div className="flex items-center gap-1 text-blue-600 font-semibold">
            <FaDollarSign className="text-sm" />
            <span className="text-sm">{formatPrice(service.price, service.pricingUnit)}</span>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between text-xs text-gray-500 mb-4">
        <div className="flex items-center gap-1">
          <FaClock className="text-xs" />
          <span>Delivery: {service.deliveryTime || 'Varies'}</span>
        </div>
        <div className="flex items-center gap-1">
          <span>Category: {service.serviceCategory?.name || 'General'}</span>
        </div>
      </div>

      <div className="flex gap-2">
        <button className="flex-1 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors duration-200 flex items-center justify-center gap-2">
          <FaExternalLinkAlt className="text-xs" />
          View Details
        </button>
        <button className="flex-1 border border-blue-600 text-blue-600 hover:bg-blue-50 px-4 py-2 rounded-lg text-sm font-medium transition-colors duration-200">
          Contact Provider
        </button>
      </div>
    </div>
  );
}

export default function ServiceGallery({ filters, onPageChange, className = '' }) {
  // Build query parameters for the API call
  const queryParams = React.useMemo(() => {
    const params = {
      page: filters.page,
      size: filters.size,
      sortField: filters.sortField,
      sortOrder: filters.sortOrder,
    };

    if (filters.searchTerm) {
      params.searchTerm = filters.searchTerm;
    }

    if (filters.serviceCategoryId.length > 0) {
      params.serviceCategoryId = filters.serviceCategoryId.join(',');
    }

    if (filters.vendorId.length > 0) {
      params.vendorId = filters.vendorId.join(',');
    }

    if (filters.minPrice) {
      params.minPrice = filters.minPrice;
    }

    if (filters.maxPrice) {
      params.maxPrice = filters.maxPrice;
    }

    if (filters.minRating > 0) {
      params.minRating = filters.minRating;
    }

    if (filters.pricingUnit) {
      params.pricingUnit = filters.pricingUnit;
    }

    if (filters.isFeatured) {
      params.isFeatured = filters.isFeatured;
    }

    return params;
  }, [filters]);

  // Debounce fetch
  function debouncePromise(fn, delay) {
    let timer;
    let lastArgs;
    return (...args) => {
      lastArgs = args;
      return new Promise((resolve) => {
        if (timer) clearTimeout(timer);
        timer = setTimeout(() => {
          resolve(fn(...lastArgs));
        }, delay);
      });
    };
  }

  const debouncedFetchRef = React.useRef(
    debouncePromise(async (params) => {
      try {
        const response = await serviceService.getServices(params);
        return response;
      } catch (error) {
        console.error('Error fetching services:', error);
        throw error;
      }
    }, 300)
  );

  const {
    data: servicesData,
    isLoading,
    isError,
    error,
    isFetching,
  } = useQuery({
    queryKey: ['services', queryParams],
    queryFn: () => debouncedFetchRef.current(queryParams),
    keepPreviousData: true,
    staleTime: 5 * 60 * 1000, // 5 minutes
    retry: false,
  });

  // Extract data from the response
  let services = [];
  let totalRecords = 0;
  let page = filters.page;
  let size = filters.size;

  if (servicesData?.data?.services) {
    services = servicesData.data.services;
    totalRecords = servicesData.data.pagination?.totalRecords || 0;
    page = servicesData.data.pagination?.currentPage || page;
    size = servicesData.data.pagination?.pageSize || size;
  }

  // Calculate pagination
  const totalPages = Math.ceil(totalRecords / size);
  const hasNextPage = page < totalPages;
  const hasPrevPage = page > 1;

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= totalPages) {
      onPageChange(newPage);
    }
  };

  if (isLoading && services.length === 0) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {[...Array(6)].map((_, index) => (
          <div key={index} className="bg-white rounded-lg shadow-md p-6 animate-pulse">
            <div className="h-4 bg-gray-200 rounded mb-4"></div>
            <div className="h-3 bg-gray-200 rounded mb-2"></div>
            <div className="h-3 bg-gray-200 rounded mb-4"></div>
            <div className="flex justify-between">
              <div className="h-3 bg-gray-200 rounded w-20"></div>
              <div className="h-3 bg-gray-200 rounded w-16"></div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <div className="text-center py-12">
        <div className="text-red-500 mb-4">
          <svg className="w-12 h-12 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <h3 className="text-lg font-medium text-gray-900 mb-2">Unable to load services</h3>
        <p className="text-gray-500">{error?.message || 'Something went wrong. Please try again.'}</p>
      </div>
    );
  }

  if (services.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="text-gray-400 mb-4">
          <svg className="w-12 h-12 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
          </svg>
        </div>
        <h3 className="text-lg font-medium text-gray-900 mb-2">No services found</h3>
        <p className="text-gray-500">Try adjusting your filters or search terms</p>
      </div>
    );
  }

  return (
    <div className={className}>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {services.map((service) => (
          <ServiceCard key={service._id} service={service} />
        ))}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="mt-8">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white p-4 rounded-lg shadow-sm">
            <div className="text-sm text-gray-600 text-center sm:text-left">
              Page {page} of {totalPages} • Showing{" "}
              {(page - 1) * size + 1} to{" "}
              {Math.min(page * size, totalRecords)} of{" "}
              {totalRecords} services
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => handlePageChange(page - 1)}
                disabled={page <= 1}
                className="px-4 sm:px-6 py-2 text-base font-medium border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <span>Previous</span>
              </button>

              {/* Mobile page numbers */}
              <div className="flex sm:hidden items-center gap-1">
                <span className="text-sm font-medium px-2">
                  {page} / {totalPages}
                </span>
              </div>

              {/* Desktop page numbers */}
              <div className="hidden sm:flex items-center gap-1">
                {(() => {
                  const pages = [];
                  const maxPages = 5;

                  // Always show first page
                  pages.push(
                    <button
                      key={1}
                      className={`w-10 h-10 p-0 border rounded ${
                        1 === page
                          ? "bg-blue-500 hover:bg-blue-600 text-white border-blue-500"
                          : "border-gray-300 hover:bg-gray-50"
                      }`}
                      onClick={() => handlePageChange(1)}
                    >
                      1
                    </button>
                  );

                  // Add ellipsis if needed
                  if (page > 3) {
                    pages.push(
                      <span key="start-ellipsis" className="px-1">
                        ...
                      </span>
                    );
                  }

                  // Add middle pages
                  const startPage = Math.max(2, page - 1);
                  const endPage = Math.min(
                    totalPages - 1,
                    page + 1
                  );

                  for (let i = startPage; i <= endPage; i++) {
                    if (i > 1 && i < totalPages) {
                      pages.push(
                        <button
                          key={i}
                          className={`w-10 h-10 p-0 border rounded ${
                            i === page
                              ? "bg-blue-500 hover:bg-blue-600 text-white border-blue-500"
                              : "border-gray-300 hover:bg-gray-50"
                          }`}
                          onClick={() => handlePageChange(i)}
                        >
                          {i}
                        </button>
                      );
                    }
                  }

                  // Add ellipsis if needed
                  if (page < totalPages - 2) {
                    pages.push(
                      <span key="end-ellipsis" className="px-1">
                        ...
                      </span>
                    );
                  }

                  // Always show last page if there is more than 1 page
                  if (totalPages > 1) {
                    pages.push(
                      <button
                        key={totalPages}
                        className={`w-10 h-10 p-0 border rounded ${
                          totalPages === page
                            ? "bg-blue-500 hover:bg-blue-600 text-white border-blue-500"
                            : "border-gray-300 hover:bg-gray-50"
                        }`}
                        onClick={() => handlePageChange(totalPages)}
                      >
                        {totalPages}
                      </button>
                    );
                  }

                  return pages;
                })()}
              </div>

              <button
                onClick={() => handlePageChange(page + 1)}
                disabled={page >= totalPages}
                className="px-4 sm:px-6 py-2 text-base font-medium border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <span>Next</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
