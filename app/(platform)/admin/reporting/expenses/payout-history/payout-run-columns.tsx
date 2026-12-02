"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { format } from "date-fns";
import Image from "next/image";
import type { ImplementerPayoutHistoryType } from "#/app/(platform)/admin/reporting/expenses/payout-history/actions";
import TriggerConfirmPayout from "#/app/(platform)/admin/reporting/expenses/payout-history/trigger-confirm-payout";
import RenderParsedPhoneNumber from "#/components/common/render-parsed-phone-number";
import { sortBy } from "#/lib/table-view";
import ArrowDownIcon from "#/public/icons/arrow-drop-down.svg";
import ArrowUpIcon from "#/public/icons/arrow-up-icon.svg";

export const payoutRunColumns: ColumnDef<ImplementerPayoutHistoryType>[] = [
  {
    id: "button",
    cell: ({ row }) => {
      return (
        <button
          type="button"
          onClick={row.getToggleExpandedHandler()}
          className="cursor-pointer px-4 py-2"
        >
          {row.getIsExpanded() ? (
            <Image
              unoptimized
              priority
              src={ArrowUpIcon}
              alt="Arrow Up Icon"
              width={16}
              height={16}
            />
          ) : (
            <Image
              unoptimized
              priority
              src={ArrowDownIcon}
              alt="Arrow Down Icon"
              width={16}
              height={16}
            />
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
