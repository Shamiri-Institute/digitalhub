import { cn } from "#/lib/utils";

export type Stat = { label: string; value: number | string; alarm?: boolean };

/** A row of counts. A count marked `alarm` turns red when it is above zero. */
export function StatCards({ stats }: { stats: Stat[] }) {
  return (
    <dl className="grid grid-cols-2 divide-grey-border overflow-hidden rounded-xl border border-grey-border bg-white lg:auto-cols-fr lg:grid-flow-col lg:divide-x">
      {stats.map((stat) => (
        <div key={stat.label} className="flex flex-col gap-1 p-4">
          <dt className="text-sm text-shamiri-text-dark-grey">{stat.label}</dt>
          <dd
            className={cn(
              "text-2xl font-semibold tabular-nums text-shamiri-black",
              stat.alarm &&
                typeof stat.value === "number" &&
                stat.value > 0 &&
                "text-shamiri-light-red",
            )}
          >
            {stat.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
