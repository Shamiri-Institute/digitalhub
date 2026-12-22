"use client";

import { CheckCircle2, ChevronDown, Circle, RefreshCw, XCircle } from "lucide-react";
import type { SchoolPanelData } from "#/components/common/schools/school-view-layout";
import { Popover, PopoverContent, PopoverTrigger } from "#/components/ui/popover";
import { cn, sessionDisplayName } from "#/lib/utils";

type MilestoneStatus = "occurred" | "cancelled" | "rescheduled" | "upcoming";

function milestonePhase(name: string) {
  const upper = name.toUpperCase();
  if (upper.startsWith("PRE")) return "Baseline";
  if (upper.startsWith("DFU")) return "Follow-up";
  return "Intervention";
}

export default function SessionsOccurredWidget({
  sessions,
  types,
}: {
  sessions: SchoolPanelData["interventionSessions"];
  types?: NonNullable<SchoolPanelData["hub"]>["sessions"];
}) {
  const milestones =
    types
      ?.filter(
        (sessionType) =>
          sessionType.sessionType === "INTERVENTION" ||
          sessionType.sessionType === "DATA_COLLECTION",
      )
      .map((sessionType) => {
        const match = sessions.find(
          (session) => session.session?.sessionName === sessionType.sessionName,
        );
        const status: MilestoneStatus =
          match?.status === "Cancelled"
            ? "cancelled"
            : match?.status === "Rescheduled" && !match.occurred
              ? "rescheduled"
              : match?.occurred
                ? "occurred"
                : "upcoming";
        return {
          name: sessionType.sessionName,
          label: sessionDisplayName(sessionType.sessionName),
          phase: milestonePhase(sessionType.sessionName),
          status,
        };
      }) ?? [];

  if (milestones.length === 0) return null;

  const occurredCount = milestones.filter((item) => item.status === "occurred").length;
  const nextUp = milestones.find(
    (item) => item.status === "upcoming" || item.status === "rescheduled",
  );
  const percent = Math.round((occurredCount / milestones.length) * 100);
  const phases = ["Baseline", "Intervention", "Follow-up"]
    .map((phase) => ({
      phase,
      items: milestones.filter((item) => item.phase === phase),
    }))
    .filter((group) => group.items.length > 0);

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl border bg-white px-3.5 py-2">
      <div className="flex items-center gap-2 text-xs">
        <span className="font-medium text-shamiri-text-dark-grey">Session progress</span>
        <span className="font-semibold tabular-nums text-shamiri-black">
          {occurredCount}/{milestones.length}
        </span>
      </div>

      <div
        aria-label={`${occurredCount} of ${milestones.length} sessions occurred`}
        className="h-2 min-w-28 flex-1 overflow-hidden rounded-full bg-shell"
      >
        <div
          className="h-full rounded-full bg-shamiri-green transition-[width] duration-300"
          style={{ width: `${percent}%` }}
        />
      </div>

      {nextUp && (
        <span className="rounded-md bg-background-secondary px-2 py-0.5 text-xs font-medium text-shamiri-text-dark-grey ring-1 ring-grey-border">
          Next: <strong className="font-semibold text-shamiri-black">{nextUp.label}</strong>
        </span>
      )}

      <Popover>
        <PopoverTrigger className="relative touch-target inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-shamiri-new-blue transition-colors hover:bg-blue-bg focus-visible:ring-2 focus-visible:ring-shamiri-new-blue focus-visible:outline-none">
          <span>All milestones</span>
          <ChevronDown aria-hidden className="size-3.5" />
        </PopoverTrigger>
        <PopoverContent align="end" className="w-80 max-w-[calc(100vw-1.5rem)] space-y-3 p-3.5">
          {phases.map(({ phase, items }) => (
            <div key={phase} className="space-y-1.5">
              <p className="text-[0.6875rem] font-medium tracking-caps text-shamiri-text-grey uppercase">
                {phase}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {items.map((item) => (
                  <span
                    key={item.name}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium tabular-nums",
                      item.status === "occurred" &&
                        "border-green-border bg-green-bg text-green-base",
                      item.status === "cancelled" && "border-red-border bg-red-bg text-red-base",
                      item.status === "rescheduled" &&
                        "border-shamiri-light-orange/35 bg-shamiri-light-orange/10 text-shamiri-dark-orange",
                      item.status === "upcoming" &&
                        "border-grey-border bg-background-secondary text-shamiri-text-grey",
                    )}
                  >
                    {item.status === "occurred" && <CheckCircle2 aria-hidden className="size-3" />}
                    {item.status === "cancelled" && <XCircle aria-hidden className="size-3" />}
                    {item.status === "rescheduled" && <RefreshCw aria-hidden className="size-3" />}
                    {item.status === "upcoming" && (
                      <Circle aria-hidden className="size-2.5 opacity-60" />
                    )}
                    {item.label}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </PopoverContent>
      </Popover>
    </div>
  );
}
