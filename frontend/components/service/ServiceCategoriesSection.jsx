import React from 'react';
import { useQuery } from '@tanstack/react-query';
import serviceService from '@/lib/services/serviceService';
import { Wrench, Cog, Package, Settings } from 'lucide-react';

const iconComponents = {
  wrench: Wrench,
  cog: Cog,
  package: Package,
  settings: Settings,
};

const getIcon = (index) => {
  const icons = Object.values(iconComponents);
  return icons[index % icons.length];
};

export default function ServiceCategoriesSection() {
  const {
    data: categories,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ['serviceCategories'],
    queryFn: () =>
      serviceService.getServices({
        page: 1,
        size: 12,
        status: 'active',
      }),
  });

  if (isLoading)
    return (
      <div className="py-10 text-center">Loading service categories...</div>
    );
  if (isError)
    return (
      <div className="py-10 text-center text-red-500">
        Error loading service categories
      </div>
    );

  const serviceCategories = categories?.data || [];

  if (serviceCategories.length === 0) return null;

  return (
    <section className="py-3 sm:py-4 lg:py-5 bg-white">
      <div className="container mx-auto px-4 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-2 sm:mb-4 gap-4">
          <div className="relative">
            <h2 className="text-lg sm:text-xl md:text-2xl font-bold text-gray-900 tracking-tight pb-1.5">
              Service Categories
            </h2>
            <div className="absolute bottom-0 left-0 w-12 sm:w-16 h-1 bg-[#0ea5e9] rounded-full"></div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4 md:gap-5">
          {serviceCategories.map((category, index) => {
            const IconComponent = getIcon(index);
            return (
              <div
                key={category.id}
                className="bg-white border border-gray-200 rounded-lg p-3 sm:p-4 md:p-5 text-center hover:shadow-lg transition-shadow cursor-pointer group"
              >
                <div className="w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-2 sm:mb-3 group-hover:bg-blue-100 transition-colors">
                  {category.image ? (
                    <img
                      src={category.image.url}
                      alt={category.image.altText || category.name}
                      className="w-8 h-8 sm:w-10 sm:h-10 md:w-12 md:h-12 object-contain"
                      onError={(e) => {
                        e.target.style.display = 'none';
                        e.target.nextElementSibling.style.display = 'flex';
                      }}
                    />
                  ) : null}
                  <IconComponent className="w-6 h-6 sm:w-7 sm:h-7 md:w-8 md:h-8 text-blue-600" style={{ display: category.image ? 'none' : 'flex' }} />
                </div>
                <h3 className="font-semibold text-gray-900 text-xs sm:text-sm md:text-base mb-1 line-clamp-2">
                  {category.name}
                </h3>
                {category.description && (
                  <p className="text-gray-600 text-xs line-clamp-2">
                    {category.description}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
