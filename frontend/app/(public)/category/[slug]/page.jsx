'use client';

import React, { useState } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import ProductCard from '@/components/product/ProductCard';
import { PageDetailSkeleton, ProductGridSkeleton } from '@/components/ui/LoadingSkeleton';
import { useQuery } from '@tanstack/react-query';
import productService from '@/lib/services/productService';
import categoryService from '@/lib/services/categoryService';
import { 
  Grid, 
  List, 
  Filter, 
  ChevronDown,
  Star,
  ShoppingCart
} from 'lucide-react';
import { useRouter } from 'next/navigation';

function formatPrice(price) {
  if (!price && price !== 0) return "";
  return new Intl.NumberFormat('en-NP', {
    style: 'currency',
    currency: 'NPR',
    maximumFractionDigits: 0
  }).format(price).replace('NPR', 'Rs.');
}

export default function CategoryPage({ params }) {
  const { slug } = React.use(params);
  const router = useRouter();
  const [viewMode, setViewMode] = useState('grid');
  const [sortBy, setSortBy] = useState('name');
  const [showFilters, setShowFilters] = useState(false);
  const [priceRange, setPriceRange] = useState({ min: 0, max: "" });

  // Fetch category details
  const {
    data: category,
    isLoading: categoryLoading,
  } = useQuery({
    queryKey: ["category", slug],
    queryFn: async () => {
      const response = await categoryService.getCategories();
      const categories = Array.isArray(response)
        ? response
        : response?.data?.categories || response?.data || response?.categories || [];
      const foundCategory = categories.find(
        (cat) => cat.slug === slug || cat.id === slug || cat._id === slug,
      );
      return foundCategory;
    },
    enabled: !!slug,
  });

  // Fetch products in this category
  const {
    data: productsData,
    isLoading: productsLoading,
    error: productsError,
  } = useQuery({
    queryKey: ["category-products", slug, sortBy, priceRange],
    queryFn: async () => {
      const response = await productService.getProducts({
        categoryId: category?.id || category?._id,
        page: 1,
        size: 100,
        status: "active",
        sortField: sortBy === 'price-low' ? 'price' : sortBy === 'price-high' ? 'price' : sortBy === 'rating' ? 'rating' : 'name',
        sortOrder: sortBy === 'price-low' ? 'asc' : sortBy === 'price-high' ? 'desc' : sortBy === 'rating' ? 'desc' : 'asc',
        minPrice: priceRange.min,
        maxPrice: priceRange.max === "" ? null : priceRange.max,
      });
      return response?.data || response;
    },
    enabled: !!(category?.id || category?._id),
  });

  const products = productsData?.products || [];

  const handleProductClick = (productId) => {
    router.push(`/product/${productId}`);
  };

  if (categoryLoading) {
    return (
      <MainLayout>
        <div className="min-h-screen bg-slate-50"><PageDetailSkeleton /></div>
      </MainLayout>
    );
  }

  if (!category) {
    return (
      <MainLayout>
        <div className="min-h-screen bg-gray-50 flex items-center justify-center">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Category not found</h2>
            <p className="text-gray-600 mb-4">The requested category does not exist.</p>
            <button
              onClick={() => router.push('/')}
              className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
            >
              Back to Home
            </button>
          </div>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="min-h-screen bg-gray-50">
        {/* Category Header */}
        <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white">
          <div className="max-w-7xl mx-auto px-4 py-12">
            <h1 className="text-3xl md:text-4xl font-bold mb-4">{category.name}</h1>
            <p className="text-lg opacity-90 mb-6">
              {category.description || `Browse our collection of ${category.name} products`}
            </p>
            <div className="flex items-center gap-4 text-sm">
              <span className="bg-white/20 px-3 py-1 rounded-full">
                {products.length} Products
              </span>
              <span className="bg-white/20 px-3 py-1 rounded-full">
                Free Shipping on orders above Rs. 1000
              </span>
            </div>
          </div>
        </div>

        {/* Filters and Controls */}
        <div className="bg-white border-b sticky top-0 z-10">
          <div className="max-w-7xl mx-auto px-4 py-4">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              {/* Mobile Filter Toggle */}
              <button
                onClick={() => setShowFilters(!showFilters)}
                className="md:hidden flex items-center gap-2 text-gray-600 hover:text-gray-900"
              >
                <Filter className="w-4 h-4" />
                Filters
                <ChevronDown className={`w-4 h-4 transition-transform ${showFilters ? 'rotate-180' : ''}`} />
              </button>

              {/* Sort Options */}
              <div className="flex items-center gap-4">
                <span className="text-sm text-gray-600">Sort by:</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="name">Name</option>
                  <option value="price-low">Price: Low to High</option>
                  <option value="price-high">Price: High to Low</option>
                  <option value="rating">Rating</option>
                </select>
              </div>

              {/* View Mode Toggle */}
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setViewMode('grid')}
                  className={`p-2 rounded ${viewMode === 'grid' ? 'bg-blue-100 text-blue-600' : 'text-gray-400 hover:text-gray-600'}`}
                >
                  <Grid className="w-5 h-5" />
                </button>
                <button
                  onClick={() => setViewMode('list')}
                  className={`p-2 rounded ${viewMode === 'list' ? 'bg-blue-100 text-blue-600' : 'text-gray-400 hover:text-gray-600'}`}
                >
                  <List className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Filters Panel */}
            {(showFilters || window.innerWidth >= 768) && (
              <div className="mt-4 pt-4 border-t">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* Price Range */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Price Range
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        placeholder="Min"
                        value={priceRange.min}
                        onChange={(e) => setPriceRange(prev => ({ ...prev, min: parseInt(e.target.value) || 0 }))}
                        className="w-24 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                      <span className="text-gray-500">-</span>
                      <input
                        type="number"
                        placeholder="Max"
                        value={priceRange.max}
                        onChange={(e) =>
                          setPriceRange((prev) => ({
                            ...prev,
                            max: e.target.value === "" ? "" : Number(e.target.value),
                          }))
                        }
                        className="w-24 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Products Grid/List */}
        <div className="max-w-7xl mx-auto px-4 py-8">
          {productsLoading ? (
            <ProductGridSkeleton />
          ) : productsError ? (
            <div className="text-center py-12">
              <p className="text-red-500 mb-4">Error loading products</p>
              <button
                onClick={() => window.location.reload()}
                className="text-blue-600 hover:text-blue-800 underline"
              >
                Try again
              </button>
            </div>
          ) : products.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-gray-500">No products found in this category.</p>
            </div>
          ) : (
            <div className={viewMode === 'grid' ? 
              "grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6" : 
              "space-y-4"
            }>
              {products.map((product) => {
                const mappedProduct = {
                  ...product,
                  thumbnailImage: product.thumbnailImage || product.image || {
                    url: product.image?.url || "/assets/default.png",
                    altText: product.name,
                  },
                  price: Number(product.price) || 0,
                  offerPrice: product.offerPrice ? Number(product.offerPrice) : (product.price ? Number(product.price) : 0),
                  rating: product.rating || { averageRating: 0, ratingCount: 0 },
                };

                if (viewMode === 'grid') {
                  return (
                    <div key={product.id || product._id} className="h-full">
                      <ProductCard product={mappedProduct} />
                    </div>
                  );
                } else {
                  return (
                    <div key={product.id || product._id} className="bg-white rounded-lg shadow-sm p-6 hover:shadow-md transition-shadow">
                      <div className="flex gap-6">
                        <div className="w-32 h-32 bg-gray-100 rounded-lg overflow-hidden flex-shrink-0">
                          <img
                            src={mappedProduct.thumbnailImage.url}
                            alt={mappedProduct.thumbnailImage.altText}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              e.target.src = '/assets/default.png';
                            }}
                          />
                        </div>
                        <div className="flex-1">
                          <h3 className="text-lg font-semibold text-gray-900 mb-2">{product.name}</h3>
                          <div className="flex items-center gap-2 mb-2">
                            <div className="flex items-center">
                              <Star className="w-4 h-4 text-yellow-400 fill-current" />
                              <span className="ml-1 text-sm text-gray-600">
                                {mappedProduct.rating?.averageRating?.toFixed(1) || "0.0"}
                              </span>
                            </div>
                            <span className="text-gray-400">•</span>
                            <span className="text-sm text-gray-600">
                              {mappedProduct.rating?.ratingCount || 0} reviews
                            </span>
                          </div>
                          <p className="text-gray-600 mb-4 line-clamp-2">
                            {product.description || "No description available"}
                          </p>
                          <div className="flex items-center justify-between">
                            <div>
                              <span className="text-xl font-bold text-gray-900">
                                {formatPrice(mappedProduct.offerPrice || mappedProduct.price)}
                              </span>
                              {mappedProduct.offerPrice && mappedProduct.offerPrice < mappedProduct.price && (
                                <span className="ml-2 text-sm text-gray-500 line-through">
                                  {formatPrice(mappedProduct.price)}
                                </span>
                              )}
                            </div>
                            <button
                              onClick={() => handleProductClick(product.id || product._id)}
                              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
                            >
                              <ShoppingCart className="w-4 h-4" />
                              View Details
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                }
              })}
            </div>
          )}
        </div>
      </div>
    </MainLayout>
  );
}
