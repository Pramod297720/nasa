import React from 'react';

const SkeletonBlock = ({ className = '' }) => (
  <div className={`animate-pulse rounded bg-slate-200 ${className}`} />
);

export const ProductGridSkeleton = ({ count = 8 }) => (
  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
    {Array.from({ length: count }).map((_, index) => (
      <div key={index} className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <SkeletonBlock className="h-32 w-full sm:h-40" />
        <div className="space-y-3 p-3 sm:p-4">
          <SkeletonBlock className="h-4 w-4/5" />
          <SkeletonBlock className="h-3 w-1/2" />
          <SkeletonBlock className="h-5 w-2/5" />
          <SkeletonBlock className="h-9 w-full" />
        </div>
      </div>
    ))}
  </div>
);

export const PageDetailSkeleton = () => (
  <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
    <SkeletonBlock className="h-5 w-32" />
    <div className="grid gap-8 lg:grid-cols-2">
      <SkeletonBlock className="h-80 w-full sm:h-[28rem]" />
      <div className="space-y-4">
        <SkeletonBlock className="h-8 w-4/5" />
        <SkeletonBlock className="h-5 w-1/3" />
        <SkeletonBlock className="h-20 w-full" />
        <SkeletonBlock className="h-11 w-40" />
      </div>
    </div>
  </div>
);

export default SkeletonBlock;
