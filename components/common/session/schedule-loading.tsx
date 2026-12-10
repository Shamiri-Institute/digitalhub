import { Separator } from "#/components/ui/separator";
import { Skeleton } from "#/components/ui/skeleton";

export function ScheduleLoadingSkeleton() {
  return (
    <div className="flex h-full w-full flex-col">
      <div className="container w-full grow bg-white py-10">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Skeleton className="h-24 w-full rounded-lg" />
          <Skeleton className="h-24 w-full rounded-lg" />
          <Skeleton className="h-24 w-full rounded-lg" />
        </div>
        <Separator className="my-5 bg-shamiri-light-grey" />
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <Skeleton className="h-10 w-48 rounded-md" />
            <Skeleton className="h-10 w-64 rounded-md" />
          </div>
          <Skeleton className="h-[520px] w-full rounded-lg" />
        </div>
      </div>
    </div>
  );
}
