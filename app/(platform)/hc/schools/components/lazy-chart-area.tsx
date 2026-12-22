"use client";

import dynamic from "next/dynamic";
import ChartSkeleton, { CHART_STRIP_CLASS } from "#/components/charts/chart-skeleton";

// Recharts draws nothing until the browser measures its container, so loading it after the
// page costs no server-rendered chart and keeps it out of the JS before `load`.
const LazyChartArea = dynamic(() => import("./chart-area"), {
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

export default LazyChartArea;
