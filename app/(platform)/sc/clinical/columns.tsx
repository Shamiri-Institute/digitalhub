"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { formatCalendarDate } from "#/lib/date-utils";
import Image from "next/image";
import type { ClinicalCases } from "#/app/(platform)/sc/clinical/action";
import type { ReferralOptions } from "#/app/(platform)/sc/clinical/components/refer-clinical-case";
import ClinicalCaseActionsDropdownMenu from "#/components/common/clinical/clinical-case-actions-dropdown";
import { Icons } from "#/components/icons";
import { Badge } from "#/components/ui/badge";
import { sortBy } from "#/lib/table-view";
import ArrowDownIcon from "#/public/icons/arrow-drop-down.svg";
import ArrowUpIcon from "#/public/icons/arrow-up-icon.svg";

/** `extra` columns go before the actions menu. */
export function clinicalCaseColumns<T extends ClinicalCases>(
  referralOptions?: ReferralOptions,
  extra: ColumnDef<T>[] = [],
): ColumnDef<T>[] {
  return [
    {
      id: "expand",
      cell: ({ row }) => {
        return (
          <button
            type="button"
            aria-label={row.getIsExpanded() ? "Hide details" : "Show details"}
            aria-expanded={row.getIsExpanded()}
            onClick={row.getToggleExpandedHandler()}
            className="cursor-pointer px-4 py-2"
          >
            {row.getIsExpanded() ? (
              <Image unoptimized preload src={ArrowUpIcon} alt="" width={16} height={16} />
            ) : (
              <Image unoptimized preload src={ArrowDownIcon} alt="" width={16} height={16} />
            )}
          </button>
        );
      },
      enableSorting: false,
      enableHiding: false,
    },
    {
      accessorKey: "school",
      header: "School",
    },
    {
      accessorKey: "pseudonym",
      header: "Pseudonym",
      cell: ({ row }) => {
        const flagged = row.original.flagged;
        return (
          <div className="flex items-center gap-1">
            <span>{row.original.pseudonym}</span>
            {flagged ? <Icons.flagTriangleRight className="h-4 w-4 text-shamiri-red" /> : null}
          </div>
        );
      },
    },
    {
      accessorKey: "dateAdded",
      header: "Date added",
      cell: ({ row }) => {
        const date = row.original.dateAdded;
        if (!date) return "N/A";
        const parsed = new Date(date);
        if (Number.isNaN(parsed.getTime())) return "N/A";
        return formatCalendarDate(parsed);
      },
      sortingFn: sortBy((clinicalCase) => new Date(clinicalCase.dateAdded)),
    },
    {
      accessorKey: "caseStatus",
      header: "Case Status",
      cell: ({ row }) => {
        const caseStatus = row.original.caseStatus;
        return (
          <Badge variant={colors[caseStatus || "shamiri-green"]} className="uppercase">
            {caseStatus}
          </Badge>
        );
      },
    },
    {
      accessorKey: "risk",
      header: "Risk",
      cell: ({ row }) => {
        const riskLevel = row.original.risk || "N/A";
        return (
          <div className="flex flex-col items-start gap-1">
            <Badge variant={colors[riskLevel || "shamiri-green"]} className="uppercase">
              {riskLevel}
            </Badge>
            <span className="text-xs text-muted-foreground">
              {row.original.riskSource} · {formatCalendarDate(row.original.riskDate)}
            </span>
          </div>
        );
      },
    },
    {
      accessorKey: "age",
      header: "Age",
      meta: { numeric: true },
    },
    {
      accessorKey: "referralFrom",
      header: "Referral From",
    },
    ...extra,
    {
      id: "button",
      cell: ({ row }) => (
        <ClinicalCaseActionsDropdownMenu
          clinicalCase={row.original}
          role={row.original.role as "CLINICAL_LEAD" | "SUPERVISOR"}
          referralOptions={referralOptions}
        />
      ),
      enableHiding: false,
    },
  ];
}

type BadgeVariant =
  | "destructive"
  | "warning"
  | "shamiri-green"
  | "default"
  | "secondary"
  | "outline-solid";

const colors: Record<string, BadgeVariant> = {
  Active: "shamiri-green",
  FollowUp: "warning",
  Referred: "destructive",
  Terminated: "destructive",
  Low: "shamiri-green",
  Mid: "warning",
  High: "destructive",
  Severe: "destructive",
  No: "shamiri-green",
  Medium: "warning",
};
