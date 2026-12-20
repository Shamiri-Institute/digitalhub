import { cn } from "#/lib/utils";

function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      data-slot="skeleton"
      className={cn("animate-pulse rounded-md bg-shamiri-light-grey/70", className)}
      {...props}
    />
  );
}

/** Table cell placeholder for loading skeletons. Pass it as `cell: SkeletonCell` so its identity is stable. */
function SkeletonCell() {
  return <Skeleton className="h-5 w-full bg-shamiri-light-grey" />;
}

export { Skeleton, SkeletonCell };
