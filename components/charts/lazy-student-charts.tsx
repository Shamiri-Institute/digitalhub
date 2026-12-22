"use client";

import dynamic from "next/dynamic";
import ChartSkeleton from "#/components/charts/chart-skeleton";

const fourChartsLoading = () => (
  <div className="grid grid-cols-1 gap-5 py-5 sm:grid-cols-2 xl:grid-cols-4">
    <ChartSkeleton />
    <ChartSkeleton />
    <ChartSkeleton />
    <ChartSkeleton />
  </div>
);

const threeChartsLoading = () => (
  <div className="grid grid-cols-1 gap-5 py-5 sm:grid-cols-2 lg:grid-cols-3">
    <ChartSkeleton />
    <ChartSkeleton />
    <ChartSkeleton />
  </div>
);

export const LazyStudentClinicalCharts = dynamic(() => import("./student-clinical-charts"), {
  ssr: false,
  loading: fourChartsLoading,
});

export const LazyStudentDemographicsCharts = dynamic(
  () => import("./student-demographics-charts"),
  {
    ssr: false,
    loading: threeChartsLoading,
  },
);

export const LazyStudentsDetailsCharts = dynamic(() => import("./students-charts"), {
  ssr: false,
  loading: fourChartsLoading,
});
