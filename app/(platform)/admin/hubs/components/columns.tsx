"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { ChevronRight } from "lucide-react";
import Link from "next/link";

import { Tooltip, TooltipContent, TooltipTrigger } from "#/components/ui/tooltip";
import { cn } from "#/lib/utils";
import type { AdminHub } from "../queries";
import { formatCount, InfoTip } from "#/components/common/stats";
import { StateBar, states } from "./hub-stats";

const countColumn = (
  id: string,
  key: "schoolsCount" | "supervisorsCount" | "fellowsCount" | "studentsCount",
  priority: "secondary" | "tablet" | "optional",
): ColumnDef<AdminHub> => ({
  accessorKey: key,
  id,
  header: id,
  meta: { numeric: true, priority },
  cell: ({ row }) => formatCount(row.original[key]),
  enableGlobalFilter: false,
});

function SessionStatesLegend({
  counts,
  className,
}: {
  counts?: AdminHub["sessions"];
  className?: string;
}) {
  return (
    <ul className={className}>
      {states.map((s) => (
        <li key={s.key} className="flex items-center gap-1.5 tabular-nums">
          <span aria-hidden className={cn("h-2.5 w-2.5 rounded-sm", s.swatch)} />
          {counts && `${formatCount(counts[s.key])} `}
          {s.label}
        </li>
      ))}
    </ul>
  );
}

const sessionsBreakdown = (sessions: AdminHub["sessions"]) =>
  states.map((s) => `${formatCount(sessions[s.key])} ${s.label}`).join(", ");

const sessionsColumn: ColumnDef<AdminHub> = {
  id: "Sessions attended",
  meta: { headerClassName: "xl:w-78" },
  header: () => (
    <div className="flex items-center gap-1">
      Sessions attended
      <InfoTip
        label="What the session colours mean"
        className="relative touch-target my-0"
        contentClassName="max-w-64 space-y-2 font-medium"
      >
        <SessionStatesLegend className="flex flex-wrap items-center gap-x-3 gap-y-1" />
        <p>
          Unmarked: the session date has passed, but nobody has marked it attended or cancelled.
        </p>
      </InfoTip>
    </div>
  ),
  cell: ({ row }) => {
    const { sessions } = row.original;
    return (
      <div className="flex items-center gap-1.5 sm:gap-3">
        <Tooltip>
          <TooltipTrigger
            aria-label={`${row.original.hubName} sessions: ${sessionsBreakdown(sessions)}`}
            className="relative touch-target w-12 shrink-0 rounded-full py-1.5 focus-visible:outline-2 focus-visible:outline-shamiri-new-blue sm:w-auto sm:min-w-14 sm:flex-1"
          >
            <StateBar counts={sessions} />
          </TooltipTrigger>
          <TooltipContent>
            <SessionStatesLegend counts={sessions} className="space-y-0.5" />
          </TooltipContent>
        </Tooltip>
        <span className="shrink-0 text-xs tabular-nums sm:w-24 sm:text-sm">
          <strong className="text-shamiri-black">{formatCount(sessions.held)}</strong> of{" "}
          {formatCount(sessions.scheduled)}
        </span>
      </div>
    );
  },
};

export const columns: ColumnDef<AdminHub>[] = [
  {
    accessorKey: "hubName",
    header: "Hub",
    id: "Hub",
    meta: { headerClassName: "xl:w-56", cellClassName: "max-w-[9.5rem] sm:max-w-64" },
    cell: ({ row }) => (
      <Link
        href={`/admin/hubs/${row.original.id}`}
        prefetch={false}
        className="inline-flex min-h-10 max-w-full items-center py-1 font-semibold text-shamiri-black hover:underline"
      >
        <span className="truncate">{row.original.hubName}</span>
      </Link>
    ),
  },
  {
    accessorFn: (hub) => hub.coordinators.map((c) => c.coordinatorName).join(", "),
    header: "Hub managers",
    id: "Hub managers",
    meta: { headerClassName: "xl:w-64", priority: "tablet" },
    cell: ({ getValue }) => (
      <div className="max-w-xs truncate" title={getValue<string>()}>
        {getValue<string>()}
      </div>
    ),
  },
  countColumn("Schools", "schoolsCount", "optional"),
  countColumn("Supervisors", "supervisorsCount", "optional"),
  countColumn("Fellows", "fellowsCount", "secondary"),
  countColumn("Students", "studentsCount", "optional"),
  sessionsColumn,
  {
    id: "button",
    cell: ({ row }) => (
      <Link
        href={`/admin/hubs/${row.original.id}`}
        prefetch={false}
        aria-label={`Open ${row.original.hubName}`}
        className="absolute inset-0 flex items-center justify-center border-l text-shamiri-text-grey hover:text-shamiri-new-blue"
      >
        <ChevronRight className="h-5 w-5" />
      </Link>
    ),
    enableHiding: false,
  },
];
