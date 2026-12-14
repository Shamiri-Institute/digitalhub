import ChartSkeleton from "#/components/charts/chart-skeleton";
import { TableLoadingSkeleton } from "#/components/common/table-loading-skeleton";

export default function Loading() {
  return (
    <div className="container w-full grow space-y-3 py-10">
      <div className="grid grid-cols-2 gap-5 py-5 md:grid-cols-4">
        <ChartSkeleton />
        <ChartSkeleton />
        <ChartSkeleton />
        <ChartSkeleton />
      </div>
      <TableLoadingSkeleton className="space-y-3" />
    </div>
  );
}
