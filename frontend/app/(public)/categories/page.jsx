'use client';

import React, { useMemo, useState } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import CategoryGrid from '@/components/category/CategoryGrid';
import ProductDetailHeader from '@/components/product/ProductDetailHeader';
import { useQuery } from '@tanstack/react-query';
import categoryService from '@/lib/services/categoryService';
import { Search } from 'lucide-react';

const CategoryGridSkeleton = () => (
  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
    {Array.from({ length: 10 }).map((_, index) => (
      <div key={index} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="h-28 animate-pulse bg-slate-200 sm:h-32" />
        <div className="space-y-2 p-3 sm:p-4">
          <div className="h-4 w-3/4 animate-pulse rounded bg-slate-200" />
          <div className="h-3 w-full animate-pulse rounded bg-slate-100" />
          <div className="h-3 w-2/3 animate-pulse rounded bg-slate-100" />
          <div className="mt-3 h-3 w-20 animate-pulse rounded bg-amber-100" />
        </div>
      </div>
    ))}
  </div>
);

export default function CategoriesPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const { data: categoryResponse, isLoading, error } = useQuery({
    queryKey: ["categories", "all"],
    queryFn: async () => {
      return categoryService.getCategories({
        page: 1,
        size: 1000,
        searchTerm: '',
        status: "active",
        sortField: "listingOrder",
        sortOrder: "asc",
      });
    },
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
    refetchInterval: 60000,
  });

  const categories = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();
    const allCategories = categoryResponse?.data || [];
    if (!normalizedSearch) return allCategories;

    return allCategories.filter((category) =>
      [category.name, category.description]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(normalizedSearch)),
    );
  }, [categoryResponse, searchTerm]);

  return (
    <MainLayout>
      <ProductDetailHeader />
      <div className="min-h-[calc(100vh-12rem)] bg-slate-50 text-slate-900">
        <section className="border-b border-slate-200 bg-white">
          <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
            <p className="mb-2 text-sm font-bold uppercase tracking-[0.18em] text-amber-600">
              Browse our catalogue
            </p>
            <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
              <div>
                <h1 className="text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
                  Shop by category
                </h1>
                <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600 sm:text-base">
                  Find what you need faster. Select a category to view all of its products.
                </p>
              </div>
              <div className="relative w-full md:max-w-sm">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                  placeholder="Search categories"
                  className="h-11 w-full rounded-xl border border-slate-300 bg-white pl-10 pr-4 text-sm text-slate-900 outline-none transition focus:border-amber-500 focus:ring-4 focus:ring-amber-100"
                />
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
          {!isLoading && !error && (
            <p className="mb-5 text-sm font-medium text-slate-600">
              {categories.length} {categories.length === 1 ? 'category' : 'categories'} available
            </p>
          )}
          {isLoading ? (
            <CategoryGridSkeleton />
          ) : error ? (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center text-red-700">
              We couldn&apos;t load categories. Please refresh and try again.
            </div>
          ) : (
            <CategoryGrid categories={categories} searchTerm={searchTerm} />
          )}
        </section>
      </div>
    </MainLayout>
  );
}
