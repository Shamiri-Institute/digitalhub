import { Loader2 } from "lucide-react";

export default function CountWidget({
  stats,
  loading,
}: {
  stats: {
    title: string;
    count: number;
  }[];
  loading?: boolean;
}) {
  return (
    <div className="relative flex items-stretch divide-x divide-grey-border overflow-hidden rounded-xl bg-white shadow-panel">
      {stats.map((stat) => {
        return (
          <div
            key={stat.title}
            className="flex min-w-20 flex-1 flex-col items-start justify-center px-4 py-2.5"
          >
            <div className="text-xs font-medium text-muted-foreground">{stat.title}</div>
            <div className="flex min-h-7 items-center font-heading text-xl font-semibold tracking-tight tabular-nums text-shamiri-black">
              {loading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />
              ) : (
                Number(stat.count).toLocaleString()
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
