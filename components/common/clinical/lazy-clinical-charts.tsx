"use client";

import dynamic from "next/dynamic";
import ChartSkeleton from "#/components/charts/chart-skeleton";

const chartGridLoading = () => (
  <div className="grid grid-cols-1 gap-5 py-5 sm:grid-cols-2 md:grid-cols-4">
    <ChartSkeleton />
    <ChartSkeleton />
    <ChartSkeleton />
    <ChartSkeleton />
  </div>
);

export const LazyCasesBreakdown = dynamic(() => import("./cases-breakdown"), {
  ssr: false,
  loading: chartGridLoading,
});

export const LazyClinicalStats = dynamic(() => import("./clinical-stats"), {
  ssr: false,
  loading: chartGridLoading,
});

export const LazyStudentsStatsBreakdown = dynamic(() => import("./students-stats"), {
  ssr: false,
  loading: chartGridLoading,
});

export const LazyStudentsDataBreakdown = dynamic(() => import("./students-data-breakdown"), {
  ssr: false,
  loading: chartGridLoading,
});
