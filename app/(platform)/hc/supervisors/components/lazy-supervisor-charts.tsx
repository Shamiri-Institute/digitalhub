"use client";

import dynamic from "next/dynamic";
import ChartSkeleton, { CHART_STRIP_CLASS } from "#/components/charts/chart-skeleton";

const LazySupervisorCharts = dynamic(() => import("./superivor-charts"), {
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

export default LazySupervisorCharts;
