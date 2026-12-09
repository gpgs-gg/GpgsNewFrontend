import React from "react";

const Skeleton = ({ className = "" }) => (
  <div className={`animate-pulse rounded-md bg-slate-200 ${className}`} />
);

export const DashboardCardSkeleton = ({ count = 1 }) => (
  <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
    {Array.from({ length: count }).map((_, index) => (
      <div
        key={index}
        className={`w-full rounded-xl border border-slate-200 bg-white p-4 shadow-sm ${
          index === 1 ? "md:col-span-2" : ""
        }`}
      >
        <div className="flex items-center gap-3">
          <Skeleton className="h-10 w-10 rounded-lg" />

          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-3 w-24" />
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between">
          <Skeleton className="h-8 w-12" />
          <Skeleton className="h-8 w-20 rounded-lg" />
        </div>

        <div className="mt-4 space-y-2">
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-4/5" />
        </div>
      </div>
    ))}
  </div>
);