'use client';

import React, { Suspense } from 'react';
import HeroBanner from '@/components/ui/HeroBanner';
import FeaturedProductsSection from '@/components/product/FeaturedProductsSection';
import CategorySection from '@/components/category/CategorySection';
import ServiceCategoriesSection from '@/components/service/ServiceCategoriesSection';
import SecondHandMarketSection from '@/components/secondhand/SecondHandMarketSection';
import ExploreProductsSection from '@/components/product/ExploreProductsSection';
import MainLayout from '@/components/layout/MainLayout';
import DashboardMobileNav from '@/components/layout/DashboardMobileNav';

// Loading skeleton component
const SectionSkeleton = () => (
  <div className="w-full h-64 bg-gray-100 animate-pulse rounded-lg" />
);

export default function HomePage() {
  return (
    <MainLayout>
      <div className="relative min-h-screen pb-16 md:pb-0">
        <HeroBanner />
      
      {/* Featured Products Section */}
      <Suspense fallback={<SectionSkeleton />}>
        <FeaturedProductsSection />
      </Suspense>

      {/* Category Section - Kept as is */}
      <div className="py-6 bg-white">
        <Suspense fallback={<SectionSkeleton />}>
          <CategorySection />
        </Suspense>
      </div>

      {/* Service Categories Section */}
      <Suspense fallback={<SectionSkeleton />}>
        <ServiceCategoriesSection />
      </Suspense>

      {/* Second Hand Market Section */}
      <Suspense fallback={<SectionSkeleton />}>
        <SecondHandMarketSection />
      </Suspense>

      {/* Explore Products Section */}
      <Suspense fallback={<SectionSkeleton />}>
        <ExploreProductsSection />
      </Suspense>
      <DashboardMobileNav />
    </div>
    </MainLayout>
  );
}
