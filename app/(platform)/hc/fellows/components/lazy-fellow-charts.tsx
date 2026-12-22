"use client";

import dynamic from "next/dynamic";
import ChartSkeleton, { CHART_STRIP_CLASS } from "#/components/charts/chart-skeleton";

const LazyFellowsCharts = dynamic(() => import("./fellow-charts"), {
  ssr: false,
  loading: () => (
    <div className={CHART_STRIP_CLASS}>
      <ChartSkeleton />
      <ChartSkeleton />
      <ChartSkeleton />
      <ChartSkeleton />
    </div>
  ),
});

export default LazyFellowsCharts;
