"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { format } from "date-fns";
import { ChevronDown, ChevronRight } from "lucide-react";
import type { ImplementerPayoutHistoryType } from "#/app/(platform)/admin/reporting/expenses/payout-history/actions";
import TriggerConfirmPayout from "#/app/(platform)/admin/reporting/expenses/payout-history/trigger-confirm-payout";
import RenderParsedPhoneNumber from "#/components/common/render-parsed-phone-number";
import { sortBy } from "#/lib/table-view";

export const payoutRunColumns: ColumnDef<ImplementerPayoutHistoryType>[] = [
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
    cell: ({ row }) => {
      return (
        <TriggerConfirmPayout
          dateAdded={row.original.dateAdded}
          disabled={!!row.original.confirmedAt}
        />
      );
    },
    header: "Confirm Payout",
    id: "confirmPayout",
  },
  {
    cell: ({ row }) => {
      const downloadCSV = () => {
        const fellowDetails = row.original.fellowDetails;
        const headers = [
          "Fellow Name",
          "Hub",
          "Supervisor Name",
          "MPESA Number",
          "Mpesa Name",
          "Amount",
        ];
        const csvContent = [
          headers.join(","),
          ...fellowDetails.map((fellow) => {
            const phone = RenderParsedPhoneNumber(fellow.mpesaNumber ?? undefined);
            return [
              `"${fellow.fellowName}"`,
              `"${fellow.hub}"`,
              `"${fellow.supervisorName ?? ""}"`,
              `"${typeof phone === "string" ? phone : (fellow.mpesaNumber ?? "")}"`,
              `"${fellow.fellowMpesaName}"`,
              fellow.totalAmount,
            ].join(",");
          }),
        ].join("\n");

        const blob = new Blob([csvContent], {
          type: "text/csv;charset=utf-8;",
        });
        const link = document.createElement("a");
        const url = URL.createObjectURL(blob);
        link.setAttribute("href", url);
        link.setAttribute(
          "download",
          `payout_${row.original.dateAdded.toISOString().split("T")[0]}.csv`,
        );
        link.style.visibility = "hidden";
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      };

      return (
        <button
          type="button"
          onClick={downloadCSV}
          className="text-shamiri-new-blue hover:underline"
        >
          Download .csv
        </button>
      );
    },
    header: "Action",
    id: "action",
  },
];
