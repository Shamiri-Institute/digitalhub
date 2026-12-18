"use client";

import type { ColumnDef } from "@tanstack/react-table";
import Link from "next/link";

import DataTable from "#/components/data-table";
import { StatusBadge } from "#/components/referrals/badges";
import { formatDateTimeIn } from "#/lib/date-utils";
import type { SupportRequest } from "#/lib/teacher-referrals/clinical-queries";

function columns(timeZone: string | null): ColumnDef<SupportRequest>[] {
  return [
    {
      id: "Referral",
      header: "Referral",
      accessorFn: (r) => `${r.reference} ${r.studentName ?? ""}`,
      cell: ({ row: { original: r } }) => (
        <div className="flex flex-col items-start gap-1">
          <Link
            href={`/cl/referrals/${r.referralId}`}
            className="font-semibold text-shamiri-new-blue tabular-nums hover:underline"
          >
            {r.reference}
          </Link>
          <span>{r.studentName ?? "Unnamed student"}</span>
        </div>
      ),
    },
    {
      id: "School",
      header: "School",
      accessorFn: (r) => `${r.schoolName} ${r.teacherName ?? ""}`,
      cell: ({ row: { original: r } }) => (
        <>
          {r.schoolName}
          {r.teacherName && <span className="block text-muted-foreground">{r.teacherName}</span>}
        </>
      ),
    },
    {
      id: "Request",
      header: "Request",
      accessorFn: (r) => `${r.reason ?? ""} ${r.note ?? ""}`,
      cell: ({ row: { original: r } }) => (
        <div className="flex max-w-md flex-col gap-1 break-words whitespace-normal">
          {r.reason && <span className="font-medium">{r.reason}</span>}
          {r.note && <span className="whitespace-pre-line">{r.note}</span>}
        </div>
      ),
    },
    {
      id: "Requested",
      header: "Requested",
      accessorFn: (r) => r.requestedAt.toISOString(),
      cell: ({ row: { original: r } }) =>
        timeZone ? (
          <span className="tabular-nums">{formatDateTimeIn(r.requestedAt, timeZone)}</span>
        ) : null,
    },
    {
      id: "Status",
      header: "Status",
      accessorFn: (r) => r.status,
      cell: ({ row }) => <StatusBadge status={row.original.status} />,
    },
  ];
}

export function SupportRequestsTable({
  rows,
  timeZone,
}: {
  rows: SupportRequest[];
  timeZone: string | null;
}) {
  return (
    <DataTable
      data={rows}
      columns={columns(timeZone)}
      className="data-table bg-white"
      emptyStateMessage="No open support requests"
      getRowCanExpand={() => false}
      editColumns={false}
    />
  );
}
