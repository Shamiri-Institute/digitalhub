import type { ReactNode } from "react";
import ChartSkeleton from "#/components/charts/chart-skeleton";
import InfoCardSkeleton from "#/components/info-card-skeleton";
import { Separator } from "#/components/ui/separator";
import { Skeleton } from "#/components/ui/skeleton";

export default function HubStudentLoadingPage() {
  function renderChartWidgets(num: number) {
    const out: ReactNode[] = [];
    for (let i = 0; i < num; i++) {
      out.push(<ChartSkeleton key={i} />);
    }

    return out;
  }

  return (
    <div className="flex h-full flex-col bg-white">
      <div className="container w-full grow space-y-3 py-7">
        <Skeleton className="h-9 w-36" />
        <Separator />
        <div className="grid grid-cols-2 gap-5 py-5 md:grid-cols-4">
          <InfoCardSkeleton />
          <InfoCardSkeleton />
          <InfoCardSkeleton />
          <InfoCardSkeleton />
        </div>
        <div className="grid grid-cols-1 gap-5 py-5 sm:grid-cols-2 xl:grid-cols-4">
          {renderChartWidgets(4)}
        </div>
        <div className="grid grid-cols-1 gap-5 py-5 sm:grid-cols-2 xl:grid-cols-4">
          {renderChartWidgets(4)}
        </div>
        <div className="grid grid-cols-1 gap-5 py-5 sm:grid-cols-2 xl:grid-cols-3">
          {renderChartWidgets(3)}
        </div>
      </div>
    </div>
  );
}
