
import React from "react";

const Skeleton = ({ className = "" }) => (
  <div className={`animate-pulse bg-gray-200 rounded-lg ${className}`} />
);

const SalaryEditSkeleton = () => {
  return (
    <div className="max-w-12xl mx-auto px-6 space-y-6">

      {/* HEADER */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-3">
            <Skeleton className="w-10 h-10" />
            <div className="space-y-2">
              <Skeleton className="h-7 w-36" />
              <Skeleton className="h-4 w-48" />
            </div>
          </div>

          <Skeleton className="h-5 w-40" />

          <div className="flex gap-3">
            <Skeleton className="h-10 w-24" />
            <Skeleton className="h-10 w-36" />
          </div>
        </div>
      </div>

      {/* SALARY DETAILS */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200  p-6">
        <Skeleton className="h-7 w-40 mb-6" />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="space-y-2">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-11 w-full" />
            </div>
          ))}
        </div>

        <Skeleton className="h-3 w-80 mt-5" />
      </div>

      {/* ADJUSTMENT + PAYMENT */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">

        {/* ADJUSTMENT */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200  p-6 space-y-6">
          <div className="space-y-2">
            <Skeleton className="h-7 w-60" />
            <Skeleton className="h-3 w-48" />
          </div>

          {[1, 2].map((item) => (
            <div key={item} className="space-y-4">
              <Skeleton className="h-5 w-32" />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Skeleton className="h-11 w-full" />
                <Skeleton className="h-11 w-full" />
              </div>
            </div>
          ))}
        </div>

        {/* PAID AMOUNT */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200  p-6 space-y-6">
          <div className="flex justify-between">
            <div className="space-y-2">
              <Skeleton className="h-7 w-48" />
              <Skeleton className="h-3 w-52" />
            </div>
            <Skeleton className="h-10 w-24" />
          </div>

          {[1, 2].map((item) => (
            <div key={item} className="space-y-4">
              <Skeleton className="h-5 w-32" />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Skeleton className="h-11 w-full" />
                <Skeleton className="h-11 w-full" />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* WORK LOG */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Skeleton className="h-40 w-full" />

        <div className="bg-white border border-gray-200  rounded-xl p-5 space-y-4">
          <Skeleton className="h-6 w-40" />

          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="border rounded-lg p-3 border-gray-200  space-y-3">
              <div className="flex justify-between">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-3 w-28" />
              </div>
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-3/4" />
            </div>
          ))}
        </div>
      </div>

      {/* FOOTER */}
      <div className="flex justify-end gap-5 pb-6">
        <Skeleton className="h-10 w-24" />
        <Skeleton className="h-10 w-36" />
      </div>

    </div>
  );
};

export default SalaryEditSkeleton;
