"use client";

import type { ColumnDef } from "@tanstack/react-table";
import Link from "next/link";

import DataTable from "#/components/data-table";
import { Badge } from "#/components/ui/badge";
import { REFERRAL_SERVICE_LABELS } from "#/db/enums";
import { formatDateIn, formatDateTimeIn } from "#/lib/date-utils";
import { notYetSeen } from "#/lib/teacher-referrals/queue";
import type { QueueReferral } from "#/lib/teacher-referrals/clinical-queries";
import { cn } from "#/lib/utils";
import { StatusBadge, UrgencyBadge } from "#/components/referrals/badges";

export type QueueRow = QueueReferral & { overdue: boolean; teacherUpdate: boolean };

function columns(timeZone: string | null, basePath: string): ColumnDef<QueueRow>[] {
  return [
    {
      id: "Referral",
      header: "Referral",
      accessorFn: (r) => `${r.reference} ${r.studentName ?? ""}`,
      cell: ({ row: { original: r } }) => (
        <div className="flex flex-col items-start gap-1">
          <Link
            href={`${basePath}/${r.id}`}
            className="font-semibold text-shamiri-new-blue tabular-nums hover:underline"
          >
            {r.reference}
          </Link>
          <span>{r.studentName ?? "Unnamed student"}</span>
        </div>
      ),
    },
    {
      id: "Urgency",
      header: "Urgency",
      cell: ({ row }) => <UrgencyBadge urgency={row.original.urgency} />,
    },
    {
      id: "School",
      header: "School",
      accessorFn: (r) => `${r.schoolName} ${r.hubName}`,
      cell: ({ row: { original: r } }) => (
        <>
          {r.schoolName}
          <span className="block text-muted-foreground">{r.hubName}</span>
        </>
      ),
    },
    { id: "Service", header: "Service", accessorFn: (r) => REFERRAL_SERVICE_LABELS[r.service] },
    {
      id: "Status",
      header: "Status",
      accessorFn: (r) => r.status,
      cell: ({ row: { original: r } }) => (
        <div className="flex flex-col items-start gap-1">
          <StatusBadge status={r.status} />
          {r.teacherUpdate && (
            <Badge variant="warning" className="text-xs font-medium">
              Updated by the teacher
            </Badge>
          )}
        </div>
      ),
    },
    {
      id: "Deadline",
      header: "Deadline",
      accessorFn: (r) => r.dueAt?.toISOString() ?? "",
      cell: ({ row: { original: r } }) =>
        r.dueAt && timeZone && notYetSeen(r) ? (
          <span className={cn("tabular-nums", r.overdue && "font-semibold text-shamiri-light-red")}>
            {formatDateTimeIn(r.dueAt, timeZone)}
            {r.overdue && <span className="block">Past the deadline</span>}
          </span>
        ) : null,
    },
    {
      id: "Appointment",
      header: "Appointment",
      accessorFn: (r) => r.appointmentAt?.toISOString() ?? "",
      cell: ({ row: { original: r } }) =>
        r.appointmentAt && timeZone && r.status === "APPOINTMENT_SET" ? (
          <span className="tabular-nums">{formatDateIn(r.appointmentAt, timeZone)}</span>
        ) : null,
    },
  ];
}

export function QueueTable({
  rows,
  timeZone,
  basePath,
}: {
  rows: QueueRow[];
  timeZone: string | null;
  basePath: string;
}) {
  return (
    <DataTable
      data={rows}
      columns={columns(timeZone, basePath)}
      className="data-table bg-white"
      emptyStateMessage="No referrals here"
      getRowCanExpand={() => false}
      editColumns={false}
    />
  );
}
