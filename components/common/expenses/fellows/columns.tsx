"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { ChevronDown, ChevronRight } from "lucide-react";
import type { HubFellowsAttendancesType } from "#/app/(platform)/hc/reporting/expenses/fellows/actions";
import type { SupervisorFellowsAttendancesType } from "#/app/(platform)/sc/reporting/expenses/fellows/actions";
import RenderParsedPhoneNumber from "#/components/common/render-parsed-phone-number";
import { Badge } from "#/components/ui/badge";
import { Checkbox } from "#/components/ui/checkbox";
import { formatCalendarDate } from "#/lib/date-utils";

export const columns: ColumnDef<HubFellowsAttendancesType | SupervisorFellowsAttendancesType>[] = [
  {
    id: "expand",
    cell: ({ row }) => {
      return (
        <button
          type="button"
          aria-label={row.getIsExpanded() ? "Hide details" : "Show details"}
          aria-expanded={row.getIsExpanded()}
          onClick={row.getToggleExpandedHandler()}
          className="relative touch-target flex h-full w-full cursor-pointer items-center justify-center px-2 py-2 text-shamiri-text-grey hover:text-shamiri-black"
        >
          {row.getIsExpanded() ? (
            <ChevronDown aria-hidden className="size-4 transition-transform" />
          ) : (
            <ChevronRight aria-hidden className="size-4 transition-transform" />
          )}
        </button>
      );
    },
    enableSorting: false,
    enableHiding: false,
  },
  {
    accessorKey: "fellowName",
    header: "Fellow Name",
    cell: ({ getValue }) => {
      const value = getValue<string | null | undefined>() ?? "";
      return (
        <span className="block max-w-[130px] truncate" title={value || undefined}>
          {value}
        </span>
      );
    },
  },
  {
    accessorKey: "hub",
    header: "Hub",
    meta: { priority: "optional" },
    cell: ({ getValue }) => {
      const value = getValue<string | null | undefined>() ?? "";
      return (
        <span className="block max-w-[110px] truncate" title={value || undefined}>
          {value}
        </span>
      );
    },
  },
  {
    accessorKey: "supervisorName",
    id: "Supervisor Name",
    header: () => (
      <span className="block max-w-[5.75rem] whitespace-normal leading-tight">Supervisor Name</span>
    ),
    meta: { headerClassName: "whitespace-normal", priority: "tablet" },
    cell: ({ getValue }) => {
      const value = getValue<string | null | undefined>() ?? "";
      return (
        <span className="block max-w-[120px] truncate" title={value || undefined}>
          {value}
        </span>
      );
    },
  },
  {
    accessorKey: "specialSession",
    id: "Special Session",
    header: () => (
      <span className="block max-w-[4.5rem] whitespace-normal leading-tight">Special Session</span>
    ),
    meta: { numeric: true, headerClassName: "whitespace-normal", priority: "optional" },
  },
  {
    accessorKey: "preVsMain",
    id: "Pre vs Main sessions",
    header: () => (
      <span className="block max-w-[6rem] whitespace-normal leading-tight">
        Pre vs Main sessions
      </span>
    ),
    meta: { headerClassName: "whitespace-normal", priority: "optional" },
  },
  {
    accessorKey: "trainingSupervision",
    id: "Training vs Supervision",
    header: () => (
      <span className="block max-w-[6rem] whitespace-normal leading-tight">
        Training vs Supervision
      </span>
    ),
    meta: { headerClassName: "whitespace-normal", priority: "optional" },
  },
  {
    accessorKey: "paidAmount",
    id: "Paid Amount (KES)",
    header: () => (
      <span className="block max-w-[5.5rem] whitespace-normal leading-tight">
        Paid Amount (KES)
      </span>
    ),
    meta: { numeric: true, headerClassName: "whitespace-normal", priority: "secondary" },
  },
  {
    accessorKey: "totalAmount",
    id: "Total Amount (KES)",
    header: () => (
      <span className="block max-w-[5.5rem] whitespace-normal leading-tight">
        Total Amount (KES)
      </span>
    ),
    meta: { numeric: true, headerClassName: "whitespace-normal" },
  },
];

export const subColumns: ColumnDef<
  | HubFellowsAttendancesType["attendances"][number]
  | SupervisorFellowsAttendancesType["attendances"][number]
>[] = [
  {
    id: "checkbox",
    header: ({ table }) => (
      <Checkbox
        checked={
          table.getIsAllPageRowsSelected() || (table.getIsSomePageRowsSelected() && "indeterminate")
        }
        onCheckedChange={(val) => table.toggleAllPageRowsSelected(!!val)}
        aria-label="Select all"
        className={"h-5 w-5 border-shamiri-light-grey bg-white data-checked:bg-shamiri-new-blue"}
      />
    ),
    cell: ({ row }) => {
      return (
        <div className="flex items-center justify-center">
          <Checkbox
            checked={row.getIsSelected()}
            onCheckedChange={(val) => row.toggleSelected(!!val)}
            aria-label="Select row"
            className={
              "h-5 w-5 border-shamiri-light-grey bg-white data-checked:bg-shamiri-new-blue"
            }
          />
        </div>
      );
    },
    enableSorting: false,
    enableHiding: false,
  },
  {
    accessorKey: "session",
    header: "Session",
  },
  {
    accessorKey: "mpesaNo",
    header: "MPESA Number",
    id: "MPESA Number",
    meta: { priority: "tablet" },
    cell: ({ row }) => {
      return RenderParsedPhoneNumber(row.original.mpesaNo ?? undefined);
    },
  },
  {
    accessorKey: "schoolVenue",
    header: "School/Venue",
    meta: { priority: "secondary" },
  },
  {
    accessorKey: "dateOfAttendance",
    header: "Date of attendance",
    meta: { priority: "tablet" },
    cell: ({ row }) => {
      return row.original.dateOfAttendance
        ? formatCalendarDate(new Date(row.original.dateOfAttendance))
        : null;
    },
  },
  {
    accessorKey: "dateMarked",
    header: "Date marked",
    meta: { priority: "optional" },
    cell: ({ row }) => {
      return formatCalendarDate(new Date(row.original.dateMarked));
    },
  },
  {
    accessorKey: "group",
    header: "Group",
    meta: { priority: "optional" },
  },
  {
    accessorKey: "amount",
    header: "Amount (KES)",
    meta: { numeric: true },
  },
  {
    id: "status",
    header: "Status",
    accessorKey: "status",
    cell: ({ row }) =>
      renderPayoutStatus(row.original.executedAt, row.original.amount, row.original.confirmedAt),
  },
];

export function renderPayoutStatus(status: null | Date, amount: number, confirmedAt: null | Date) {
  if (amount < 0) {
    if (confirmedAt !== null) {
      return (
        <Badge variant="destructive" className="text-xs">
          Payment Deducted
        </Badge>
      );
    }
    return (
      <Badge variant="destructive" className="text-xs">
        Pending Deduction
      </Badge>
    );
  }

  if (amount > 0) {
    if (confirmedAt !== null) {
      return (
        <Badge variant="shamiri-green" className="text-xs">
          Payment Completed
        </Badge>
      );
    }
    if (status !== null) {
      return (
        <Badge variant="shamiri-green" className="text-xs">
          Payment Initiated
        </Badge>
      );
    }
    return (
      <Badge variant="outline" className="text-xs">
        Payment Pending
      </Badge>
    );
  }

  return (
    <Badge variant="outline" className="text-xs">
      Payment Pending
    </Badge>
  );
}
