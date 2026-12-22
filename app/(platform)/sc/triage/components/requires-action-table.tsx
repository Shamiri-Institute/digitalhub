"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { useState } from "react";
import { formatCalendarDate } from "#/lib/date-utils";
import type { TriageEventForSupervisor } from "#/app/(platform)/sc/triage/action";
import CreateClinicalCaseModal from "#/app/(platform)/sc/triage/components/create-clinical-case-modal";
import TriageDetailsModal from "#/app/(platform)/sc/triage/components/triage-details-modal";
import TriageReviewModal from "#/app/(platform)/sc/triage/components/triage-review-modal";
import DataTable from "#/components/data-table";
import { Badge } from "#/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "#/components/ui/dropdown-menu";
import { cn } from "#/lib/utils";
import { RowActionsTrigger } from "#/components/common/row-actions-menu";

type RequiresActionEvent = TriageEventForSupervisor & {
  viewSection: "requires_action";
};

const HANDOFF_LABELS: Record<string, string> = {
  WARM_HANDOFF: "Warm handoff",
  SUPERVISOR_NOTIFIED: "Notified",
  COULD_NOT_REACH: "Could not reach",
  STUDENT_REFUSED_NOTIFIED: "Student refused",
};

function RowMenu({ event }: { event: RequiresActionEvent }) {
  const [open, setOpen] = useState<"details" | "case" | "review" | null>(null);
  const close = () => setOpen(null);

  return (
    <>
      <DropdownMenu>
        <RowActionsTrigger
          label={`Actions for ${event.student.studentName ?? event.student.visibleId}`}
          className="bg-white"
        />
        <DropdownMenuContent align="end">
          <DropdownMenuLabel>
            <span className="text-shamiri-text-grey text-xs font-medium uppercase">Actions</span>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem className="text-shamiri-black" onClick={() => setOpen("details")}>
            View details
          </DropdownMenuItem>
          <DropdownMenuItem className="text-shamiri-black" onClick={() => setOpen("case")}>
            Create clinical case
          </DropdownMenuItem>
          <DropdownMenuItem className="text-shamiri-black" onClick={() => setOpen("review")}>
            Mark reviewed
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {open === "case" && (
        <CreateClinicalCaseModal triageEventId={event.id} isOpen={true} onClose={close} />
      )}
      {open === "review" && (
        <TriageReviewModal triageEventId={event.id} isOpen={true} onClose={close} />
      )}
      {open === "details" && <TriageDetailsModal event={event} isOpen={true} onClose={close} />}
    </>
  );
}

const columns: ColumnDef<RequiresActionEvent>[] = [
  {
    id: "Student",
    header: "Student",
    accessorFn: (e) => e.student.studentName ?? e.student.visibleId ?? "",
    cell: ({ row }) => (
      <span className="font-medium capitalize">
        {row.original.student.studentName?.toLowerCase() ?? row.original.student.visibleId ?? "—"}
      </span>
    ),
  },
  {
    id: "School",
    header: "School",
    accessorFn: (e) => e.student.school?.schoolName ?? "—",
  },
  {
    id: "Fellow",
    header: "Fellow",
    accessorFn: (e) => e.fellow.fellowName ?? "—",
  },
  {
    id: "Session",
    header: "Session",
    cell: ({ row }) => {
      const e = row.original;
      const label =
        e.session.session?.sessionLabel ?? e.session.sessionName ?? e.session.sessionType ?? "—";
      const date = e.session.sessionDate
        ? formatCalendarDate(new Date(e.session.sessionDate))
        : null;
      return (
        <span>
          {label}
          {date && <span className="text-shamiri-text-grey ml-1">· {date}</span>}
        </span>
      );
    },
  },
  {
    id: "Risk outcome",
    header: "Risk outcome",
    cell: ({ row }) => {
      const outcome = row.original.riskScreenOutcome;
      if (outcome === "ANY_YES")
        return <Badge className="bg-red-bg text-red-base border-red-border">Risk positive</Badge>;
      if (outcome === "ALL_NO")
        return (
          <Badge className="bg-green-bg text-green-base border-green-border">Risk negative</Badge>
        );
      return (
        <Badge variant="outline" className="text-shamiri-text-grey">
          Not completed
        </Badge>
      );
    },
  },
  {
    id: "Handoff",
    header: "Handoff",
    cell: ({ row }) => {
      const status = row.original.supervisorHandoffStatus;
      return <span>{status ? (HANDOFF_LABELS[status] ?? status) : "—"}</span>;
    },
  },
  {
    id: "Days waiting",
    header: "Days waiting",
    meta: { numeric: true },
    cell: ({ row }) => (
      <span className={cn("font-medium", row.original.daysSince > 3 && "text-red-base")}>
        {row.original.daysSince}d
      </span>
    ),
  },
  {
    id: "button",
    cell: ({ row }) => <RowMenu event={row.original} />,
    enableHiding: false,
  },
];

export default function RequiresActionTable({ events }: { events: RequiresActionEvent[] }) {
  return (
    <DataTable
      data={events}
      columns={columns}
      className="data-table data-table-action bg-white"
      emptyStateMessage="No unactioned escalations — all referrals have been reviewed or have open cases."
      disablePagination={true}
      disableSearch={events.length === 0}
      editColumns={events.length > 0}
      columnVisibilityState={{ Session: false, Handoff: false }}
    />
  );
}
