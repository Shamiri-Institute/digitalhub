"use client";

import dynamic from "next/dynamic";
import ChartSkeleton from "#/components/charts/chart-skeleton";

const LazySupervisorCharts = dynamic(() => import("./superivor-charts"), {
  ssr: false,
  loading: () => (
    <div className="grid grid-cols-1 gap-5 py-5 sm:grid-cols-2 md:grid-cols-4">
      <ChartSkeleton />
      <ChartSkeleton />
      <ChartSkeleton />
      <ChartSkeleton />
    </div>
  ),
});

export default LazySupervisorCharts;
