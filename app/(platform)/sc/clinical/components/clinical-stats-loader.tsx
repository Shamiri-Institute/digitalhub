import { Skeleton } from "#/components/ui/skeleton";

export default function ClinicalStatsLoader() {
  return (
    <div className="flex w-full flex-1 flex-col gap-3 sm:gap-2">
      <div className="grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap sm:items-center sm:gap-x-3 sm:gap-y-2">
        <div className="flex items-center rounded-lg border bg-background-secondary px-3 py-2 sm:mr-auto sm:rounded-none sm:border-0 sm:bg-transparent sm:p-0">
          <Skeleton className="h-5 w-28" />
        </div>
        <div className="flex items-center gap-2 rounded-lg border bg-white px-3 py-2 sm:rounded-none sm:border-0 sm:bg-transparent sm:p-0">
          <div className="size-2 shrink-0 rounded-full bg-shamiri-light-grey" />
          <Skeleton className="h-5 w-20" />
        </div>
        <div className="hidden h-4 w-px bg-shamiri-light-grey sm:block" />
        <div className="flex items-center gap-2 rounded-lg border bg-white px-3 py-2 sm:rounded-none sm:border-0 sm:bg-transparent sm:p-0">
          <div className="size-2 shrink-0 rounded-full bg-shamiri-light-grey" />
          <Skeleton className="h-5 w-20" />
        </div>
        <div className="hidden h-4 w-px bg-shamiri-light-grey sm:block" />
        <div className="flex items-center gap-2 rounded-lg border bg-white px-3 py-2 sm:rounded-none sm:border-0 sm:bg-transparent sm:p-0">
          <div className="size-2 shrink-0 rounded-full bg-shamiri-light-grey" />
          <Skeleton className="h-5 w-20" />
        </div>
      </div>
      <div className="h-2 w-full rounded-full bg-shamiri-light-grey" />
    </div>
  );
}
