import React, { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import ProductCard from './ProductCard';
import productService from '@/lib/services/productService';
import { ProductGridSkeleton } from '@/components/ui/LoadingSkeleton';

const ProductGallery = ({ filters, onPageChange, className = '' }) => {
  const [viewMode, setViewMode] = useState('grid'); // 'grid' or 'list'
  const router = useRouter();

  // Helper function to get product image URL
  const getProductImage = (product) => {
    if (product.thumbnailImage?.url) {
      return product.thumbnailImage.url;
    }
    if (product.medias?.length > 0) {
      const imageMedia = product.medias.find(m => m.type === 'image');
      return imageMedia?.url || '/assets/default.png';
    }
    return '/placeholder-product.png';
  };

  // Helper function to format price
  const formatPrice = (price) => {
    if (!price && price !== 0) return "";
    return new Intl.NumberFormat('en-NP', {
      style: 'currency',
      currency: 'NPR',
      maximumFractionDigits: 0
    }).format(price).replace('NPR', 'Rs.');
  };

  // Helper function to get rating display
  const getRatingDisplay = (rating) => {
    const ratingValue = Number(rating);
    return (!isNaN(ratingValue) && ratingValue >= 0) ? ratingValue.toFixed(1) : '0.0';
  };

  // Helper function to handle view details
  const handleViewDetails = (productId) => {
    router.push(`/product/${productId}`);
  };

  // Helper function to handle add to cart
  const handleAddToCart = (product) => {
    // TODO: Implement add to cart functionality
    console.log('Adding to cart:', product.name);
    // You can integrate with your cart service here
  };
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

    // When subcategories are known, query those directly. This supports legacy
    // products that have a subcategory but no direct category association.
    if (filters.categoryId.length > 0 && filters.subCategoryId.length === 0) {
      params.categoryId = filters.categoryId.join(',');
    }

    if (filters.subCategoryId.length > 0) {
      params.subCategoryId = filters.subCategoryId.join(',');
    }

    if (filters.brandId.length > 0) {
      params.brandId = filters.brandId.join(',');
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

    if (filters.condition && filters.condition !== 'all') {
      // Backend expects 'second-hand' to match PRODUCT_CONDITION.SECOND_HAND constant
      if (filters.condition === 'second_hand') {
        params.condition = 'second-hand';
      } else {
        params.condition = filters.condition;
      }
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
        clearTimeout(timer);
        timer = setTimeout(() => {
          resolve(fn(...lastArgs));
        }, delay);
      });
    };
  }

  const debouncedFetchRef = useRef();
  if (!debouncedFetchRef.current) {
    debouncedFetchRef.current = debouncePromise(
      productService.getProducts,
      300
    );
  }

  const {
    data: productsData,
    isLoading,
    isError,
    error,
    isFetching,
  } = useQuery({
    queryKey: ['products', queryParams],
    queryFn: () => debouncedFetchRef.current(queryParams),
    keepPreviousData: true,
    staleTime: 5 * 60 * 1000, // 5 minutes
    retry: false,
  });

  // Extract data from the response
  let products = [];
  let totalRecords = 0;
  let page = filters.page;
  let size = filters.size;

  if (productsData?.data) {
    products = productsData.data.products || [];
    totalRecords =
      productsData.data.pagination?.totalRecordsForCurrentFilter ??
      productsData.data.pagination?.totalRecords ??
      0;
    page = productsData.data.pagination?.page || filters.page;
    size = productsData.data.pagination?.size || filters.size;
  }

  // Calculate pagination
  const safeSize = Number(size) > 0 ? Number(size) : 12;
  const totalPages = Math.ceil(Math.max(0, Number(totalRecords) || 0) / safeSize);
  const hasNextPage = page < totalPages;
  const hasPrevPage = page > 1;
  const showPagination = totalPages > 1 && totalRecords > safeSize;

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= totalPages) {
      onPageChange(newPage);
    }
  };

  if (isError) {
    return (
      <div className={`text-center py-8 ${className}`}>
        <div className="text-red-500 mb-4">
          Error loading products: {error?.message || 'Something went wrong'}
        </div>
        <button
          onClick={() => window.location.reload()}
          className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Results Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Products
            {totalRecords > 0 && (
              <span className="text-gray-500 font-normal ml-2">
                ({totalRecords} results)
              </span>
            )}
          </h1>
        </div>
        
        {/* View Mode Toggle */}
        <div className="flex items-center space-x-2">
          <button
            type="button"
            aria-label="Grid view"
            aria-pressed={viewMode === 'grid'}
            className={`rounded-lg border p-2 transition-colors ${
              viewMode === 'grid'
                ? 'border-amber-500 bg-amber-500 text-white shadow-sm'
                : 'border-slate-300 bg-white text-slate-600 hover:border-amber-300 hover:bg-amber-50 hover:text-amber-700'
            }`}
            title="Grid View"
            onClick={() => setViewMode('grid')}
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <rect x="3" y="3" width="7" height="7" />
              <rect x="14" y="3" width="7" height="7" />
              <rect x="14" y="14" width="7" height="7" />
              <rect x="3" y="14" width="7" height="7" />
            </svg>
          </button>
          <button
            type="button"
            aria-label="List view"
            aria-pressed={viewMode === 'list'}
            className={`rounded-lg border p-2 transition-colors ${
              viewMode === 'list'
                ? 'border-amber-500 bg-amber-500 text-white shadow-sm'
                : 'border-slate-300 bg-white text-slate-600 hover:border-amber-300 hover:bg-amber-50 hover:text-amber-700'
            }`}
            title="List View"
            onClick={() => setViewMode('list')}
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
        </div>
      </div>

      {/* Loading State */}
      {isLoading && products.length === 0 && (
        <ProductGridSkeleton />
      )}

      {/* Empty State */}
      {!isLoading && products.length === 0 && (
        <div className="text-center py-12">
          <div className="text-gray-400 mb-4">
            <svg className="w-16 h-16 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 00-.707.293l-2.414-2.414a1 1 0 00-.707-.293H8.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 00-.707.293L2.586 13.586a1 1 0 00-.707.293H2a2 2 0 01-2-2V6a2 2 0 012-2h2.586a1 1 0 01.707.293l2.414 2.414a1 1 0 00.707-.293l2.414-2.414a1 1 0 01.707-.293H16a2 2 0 012 2v7a2 2 0 01-2 2h-2.586a1 1 0 01-.707-.293l-2.414-2.414a1 1 0 00-.707-.293l-2.414 2.414a1 1 0 01-.707.293z" />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No products found</h3>
          <p className="text-gray-500">
            Try adjusting your filters or search terms
          </p>
          {page > 1 && (
            <button
              type="button"
              onClick={() => onPageChange(1)}
              className="mt-4 rounded-lg bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700"
            >
              Return to page 1
            </button>
          )}
        </div>
      )}

      {/* Products Display */}
      {products.length > 0 && (
        <>
          {viewMode === 'grid' ? (
            <div className="grid grid-cols-2 items-stretch gap-2.5 sm:gap-3 md:grid-cols-3 lg:grid-cols-4">
              {products.map((product) => (
                <div
                  key={product.id || product._id}
                  className="flex min-w-0 items-stretch"
                >
                  <ProductCard
                    product={product}
                    smallCard
                    showBuyNow
                    className="h-full w-full"
                  />
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              {products.map((product) => (
                <div key={product.id || product._id} className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-lg transition-shadow">
                  <div className="flex gap-4">
                    <div className="flex-shrink-0">
                      <img
                        src={getProductImage(product)}
                        alt={product.name}
                        className="w-20 h-20 object-cover rounded-lg"
                        onError={(e) => {
                          e.target.src = '/placeholder-product.png';
                        }}
                      />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-900 mb-1">{product.name}</h3>
                      <p className="text-sm text-gray-600 mb-2 line-clamp-2">{product.description}</p>
                      <div className="flex items-center justify-between mb-2">
                        <div>
                          {product.offerPrice && product.offerPrice < product.price ? (
                            <>
                              <span className="text-lg font-bold text-orange-600">Rs. {formatPrice(product.offerPrice)}</span>
                              <span className="text-sm text-gray-500 line-through ml-2">Rs. {formatPrice(product.price)}</span>
                            </>
                          ) : (
                            <span className="text-lg font-bold text-gray-900">Rs. {formatPrice(product.price)}</span>
                          )}
                        </div>
                        <div className="flex gap-2">
                          <button 
                            onClick={() =>
                              handleViewDetails(product.id || product._id)
                            }
                            className="px-3 py-1 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 transition-colors"
                          >
                            View Details
                          </button>
                          <button 
                            onClick={() => handleAddToCart(product)}
                            className="px-3 py-1 bg-orange-600 text-white text-sm rounded hover:bg-orange-700 transition-colors"
                          >
                            Add to Cart
                          </button>
                        </div>
                      </div>
                      <div className="text-xs text-gray-500">
                        Rating: {getRatingDisplay(product.rating)} | Stock: {product.quantity || 0}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Loading Overlay */}
          {isFetching && (
            <div className="grid grid-cols-2 gap-3 py-2 sm:grid-cols-3 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="h-2 animate-pulse rounded bg-slate-200" />
              ))}
            </div>
          )}
        </>
      )}

      {/* Pagination */}
      {products.length > 0 && showPagination && (
        <div className="mt-8">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-3 text-slate-700 shadow-sm sm:p-4">
            <div className="text-center text-sm font-medium text-slate-600 sm:text-left">
              Page {page} of {totalPages} • Showing{" "}
              {(page - 1) * size + 1} to{" "}
              {Math.min(page * size, totalRecords)} of{" "}
              {totalRecords} products
            </div>

            <div className="flex max-w-full items-center gap-1.5 sm:gap-2">
              <button
                onClick={() => handlePageChange(page - 1)}
                disabled={!hasPrevPage}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 sm:px-4"
              >
                <span>Previous</span>
              </button>

              {/* Page numbers */}
              <div className="flex items-center gap-1" aria-label="Page numbers">
                {(() => {
                  const pages = [];
                  // Always show first page
                  pages.push(
                    <button
                      key={1}
                      className={`w-10 h-10 p-0 border rounded ${
                        1 === page
                          ? "border-amber-500 bg-amber-500 text-white"
                          : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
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
                          ? "border-amber-500 bg-amber-500 text-white"
                          : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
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
                          ? "border-amber-500 bg-amber-500 text-white"
                          : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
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
                disabled={!hasNextPage}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 sm:px-4"
              >
                <span>Next</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProductGallery;
