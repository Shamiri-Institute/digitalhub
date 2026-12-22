import { Loader2 } from "lucide-react";
import { cn } from "#/lib/utils";

export default function CountWidget({
  stats,
  loading,
  className,
}: {
  stats: {
    title: string;
    count: number;
  }[];
  loading?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative flex w-full items-stretch divide-x divide-grey-border overflow-hidden rounded-xl bg-white shadow-panel sm:w-auto",
        className,
      )}
    >
      {stats.map((stat) => {
        return (
          <div
            key={stat.title}
            className="flex min-w-0 flex-1 flex-col items-start justify-center px-3 py-2 sm:min-w-20 sm:flex-none sm:px-4 sm:py-2.5"
          >
            <div className="w-full truncate text-xs font-medium text-muted-foreground">
              {stat.title}
            </div>
            <div className="flex min-h-7 items-center font-heading text-xl font-semibold tracking-tight tabular-nums text-shamiri-black">
              {loading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />
              ) : (
                Number(stat.count).toLocaleString("en-KE")
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
