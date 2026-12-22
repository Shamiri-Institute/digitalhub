import ChartSkeleton, { CHART_STRIP_CLASS } from "#/components/charts/chart-skeleton";

export default function GraphLoadingIndicator() {
  return (
    <div className={CHART_STRIP_CLASS}>
      <ChartSkeleton />
      <ChartSkeleton />
      <ChartSkeleton />
      <ChartSkeleton />
    </div>
  );
}

export function CardSkeleton() {
  return <ChartSkeleton />;
}
