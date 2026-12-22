import ChartSkeleton, { CHART_STRIP_CLASS } from "#/components/charts/chart-skeleton";
import SchoolsDatatableSkeleton from "#/components/common/schools/schools-datatable-skeleton";
import { Separator } from "#/components/ui/separator";
import { Skeleton } from "#/components/ui/skeleton";
import { ImplementerRole } from "#/db/enums";

export default function Loading() {
  return (
    <div className="flex h-full flex-col bg-white">
      <div className="container w-full grow space-y-3 py-7">
        <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-start">
          <Skeleton className="h-9 w-36" />
          <Skeleton className="h-9 w-44" />
        </div>
        <Separator />
        <div className={CHART_STRIP_CLASS}>
          <ChartSkeleton />
          <ChartSkeleton />
          <ChartSkeleton />
          <ChartSkeleton />
        </div>
        <SchoolsDatatableSkeleton role={ImplementerRole.HUB_COORDINATOR} />
      </div>
    </div>
  );
}
