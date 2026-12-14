import ChartSkeleton from "#/components/charts/chart-skeleton";
import { TableLoadingSkeleton } from "#/components/common/table-loading-skeleton";
import { Separator } from "#/components/ui/separator";

export default function Loading() {
  return (
    <div className="space-y-3 px-6">
      <div className="grid grid-cols-2 gap-5 py-5 md:grid-cols-4">
        <ChartSkeleton />
        <ChartSkeleton />
        <ChartSkeleton />
        <ChartSkeleton />
      </div>
      <Separator />
      <TableLoadingSkeleton columns={7} className="space-y-3" />
    </div>
  );
}
