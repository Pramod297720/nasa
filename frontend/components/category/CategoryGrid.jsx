'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight } from 'lucide-react';

export default function CategoryGrid({ categories, searchTerm }) {
  const router = useRouter();
  const getCategoryImage = (category) => {
    const isSensitiveCategory = /adult\s*toy|adult.*accessor/i.test(category?.name || '');
    return isSensitiveCategory ? '/assets/default.png' : category?.image?.url || '/assets/default.png';
  };

  if (!categories || categories.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
        <h2 className="text-lg font-semibold text-slate-900">No categories found</h2>
        <p className="mt-2 text-sm text-slate-600">
          {searchTerm ? `No category matches “${searchTerm}”.` : 'New categories added by the admin will appear here automatically.'}
        </p>
      </div>
    );
  }

  const handleCategoryClick = (cat) => {
    router.push(`/products?categoryId=${encodeURIComponent(cat.id)}`);
  };

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
      {categories.map((category) => (
        <button
          key={category.id}
          className="group overflow-hidden rounded-2xl border border-slate-200 bg-white text-left shadow-sm transition duration-200 hover:-translate-y-1 hover:border-amber-300 hover:shadow-lg focus:outline-none focus:ring-4 focus:ring-amber-100"
          onClick={() => handleCategoryClick(category)}
          type="button"
        >
          <div
            className="flex h-28 items-center justify-center p-4 sm:h-32"
            style={{ backgroundColor: category.backgroundColor || '#fff7ed' }}
          >
            <img
              src={getCategoryImage(category)}
              alt={category.name || 'Category'}
              className="h-full w-full object-contain transition duration-200 group-hover:scale-105"
              loading="lazy"
              onError={(event) => {
                event.currentTarget.src = '/assets/default.png';
              }}
            />
          </div>
          <div className="p-3 sm:p-4">
            <h2 className="line-clamp-2 min-h-10 text-sm font-bold leading-5 text-slate-900 sm:text-base">
              {category.name}
            </h2>
            <p className="mt-1 line-clamp-2 min-h-8 text-xs leading-4 text-slate-600">
              {category.description || 'Browse products in this category.'}
            </p>
            <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-amber-700 transition group-hover:gap-2">
              View products <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </div>
        </button>
      ))}
    </div>
  );
}
