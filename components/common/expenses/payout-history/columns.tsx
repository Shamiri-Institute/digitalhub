"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { format } from "date-fns";
import { ChevronDown, ChevronRight } from "lucide-react";
import type { ImplementerPayoutHistoryType } from "#/app/(platform)/admin/reporting/expenses/payout-history/actions";
import PayoutActionsDropdown from "#/components/common/expenses/payout-history/payout-actions-dropdown";
import type { PayoutHistoryEntry } from "#/lib/actions/expenses/payout-history";
import { sortBy } from "#/lib/table-view";

export const columns: ColumnDef<PayoutHistoryEntry>[] = [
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
    accessorKey: "dateAdded",
    header: "Date Added",
    cell: ({ row }) => {
      return format(row.original.dateAdded, "dd-MM-yyyy HH:mm:ss");
    },
  },
  {
    accessorKey: "duration",
    header: "Duration",
    // A payout period starts on the day it was added.
    sortingFn: sortBy((payout) => payout.dateAdded),
  },
  {
    accessorKey: "totalPayoutAmount",
    header: "Total Payout Amount (KES)",
    meta: { numeric: true },
  },
  {
    id: "button",
    cell: ({ row }) => <PayoutActionsDropdown payout={row.original} />,
    enableHiding: false,
  },
];

export const subColumns: ColumnDef<ImplementerPayoutHistoryType["fellowDetails"][number]>[] = [
  {
    accessorKey: "fellowName",
    header: "Fellow Name",
  },
  {
    accessorKey: "fellowMpesaName",
    header: "Fellow Mpesa Name",
  },
  {
    accessorKey: "hub",
    header: "Hub",
  },
  {
    accessorKey: "supervisorName",
    header: "Supervisor Name",
  },
  {
    accessorKey: "mpesaNumber",
    header: "Mpesa Number",
  },
  {
    accessorKey: "totalAmount",
    header: "Total Amount (KES)",
    meta: { numeric: true },
  },
];
