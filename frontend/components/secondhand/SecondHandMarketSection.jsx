'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import productService from '@/lib/services/productService';
import ProductCard from '@/components/product/ProductCard';
const PAGE_SIZE = 6;

const SecondHandMarketSection = () => {
  const router = useRouter();
  const [page, setPage] = useState(1);
  const [allProducts, setAllProducts] = useState([]);
  const [hasMore, setHasMore] = useState(true);

  // Use React Query for data fetching
  const {
    data: productsData,
    isLoading,
    error,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useQuery({
    queryKey: ['second-hand-products', page],
    queryFn: async () => {
      const res = await productService.getProducts({
        page: page,
        size: PAGE_SIZE,
        sortField: 'createdAt',
        sortOrder: 'desc',
        condition: 'second-hand',
        isSecondHand: true,
      });
      return res.data;
    },
    keepPreviousData: true,
  });

  useEffect(() => {
    if (productsData?.products) {
      const newProducts = productsData.products
        .filter((product) => {
          const isSecondHand =
            product.condition === 'second_hand' ||
            product.isSecondHand === true ||
            (product.condition && product.condition.toLowerCase() === 'used') ||
            (product.name &&
              (product.name.toLowerCase().includes('second hand') ||
                product.name.toLowerCase().includes('used')));

          return isSecondHand;
        })
        .map((product) => ({
          ...product,
          isSecondHand: true,
          condition: 'second_hand',
          thumbnailImage: product.thumbnailImage ||
            product.image || {
              url: product.image?.url || '/assets/default.png',
              altText: product.name,
            },
          offerPrice: product.offerPrice || product.price,
          rating: product.rating || { averageRating: 0, ratingCount: 0 },
        }));

      if (page === 1) {
        setAllProducts(newProducts);
      } else {
        setAllProducts(prev => [...prev, ...newProducts]);
      }
      
      setHasMore(newProducts.length === PAGE_SIZE);
    }
  }, [productsData, page]);

  const handleShowMore = () => {
    if (!isFetchingNextPage && hasNextPage) {
      setPage(prev => prev + 1);
    }
  };

  const viewAllSecondHand = () => {
    const params = new URLSearchParams({
      minRating: 0,
      condition: 'second-hand',
      sortField: 'createdAt',
      sortOrder: 'desc',
      page: 1,
      size: 12,
    });
    
    router.push(`/products?${params.toString()}`);
  };

  return (
    <section className="py-3 sm:py-4 lg:py-5 bg-[#F8FAFF] border-b border-gray-100">
      <div className="container mx-auto px-4 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-2 sm:mb-4 gap-4">
          <div className="relative">
            <h2 className="text-lg sm:text-xl md:text-2xl font-bold text-gray-900 tracking-tight pb-1.5">
              Second Hand Market
            </h2>
            <div className="absolute bottom-0 left-0 w-12 sm:w-16 h-1 bg-[#22c55e] rounded-full"></div>
          </div>
          <button
            onClick={viewAllSecondHand}
            className="border-2 border-[#22c55e] text-[#22c55e] bg-white font-bold flex items-center rounded-full px-6 sm:px-8 py-2 sm:py-2.5 text-sm sm:text-base shadow-sm hover:bg-[#22c55e] hover:text-white transition-all duration-300 transform hover:-translate-y-0.5 whitespace-nowrap"
          >
            Explore All <span className="ml-2 text-lg sm:text-xl leading-none">&rarr;</span>
          </button>
        </div>

        <div className="rounded-xl bg-white shadow-[0_4px_24px_rgba(0,0,0,0.08)] p-3 sm:p-4 mb-3">
          <div className="grid grid-cols-2 xs:grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2 sm:gap-3">
            {isLoading && allProducts.length === 0 ? (
              <div className="col-span-full text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
                <p className="text-gray-500">Loading second hand products...</p>
              </div>
            ) : error ? (
              <div className="col-span-full text-center py-8">
                <p className="text-red-500">Error loading products</p>
                <button
                  onClick={() => window.location.reload()}
                  className="text-blue-600 hover:text-blue-800 underline mt-2"
                >
                  Try again
                </button>
              </div>
            ) : allProducts.length === 0 ? (
              <div className="col-span-full text-center py-8">
                <p className="text-gray-500">
                  No second hand products available at the moment.
                </p>
              </div>
            ) : (
              allProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  className="h-full w-full"
                />
              ))
            )}
          </div>

          {hasMore && (
            <div className="mt-3 text-center">
              <button
                onClick={handleShowMore}
                disabled={isFetchingNextPage}
                className="inline-flex items-center px-6 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
              >
                {isFetchingNextPage ? (
                  <div className="flex items-center gap-2">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-600"></div>
                    Loading...
                  </div>
                ) : (
                  'Show More'
                )}
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default SecondHandMarketSection;
