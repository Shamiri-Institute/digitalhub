"use client";

import { ImplementerRole } from "#/db/enums";
import type { ColumnDef } from "@tanstack/react-table";
import { parsePhoneNumberWithError } from "libphonenumber-js";
import DataTableRatingStars from "#/app/(platform)/hc/components/datatable-rating-stars";
import { FellowsDatatableMenu } from "#/components/common/fellow/fellows-datatable-menu";
import type { GroupStudent } from "#/components/common/student/students-in-group";
import { Badge } from "#/components/ui/badge";
import { Checkbox } from "#/components/ui/checkbox";

export type SchoolFellowTableData = {
  id: string;
  fellowName: string | null;
  cellNumber: string | null;
  supervisorId: string | null;
  supervisorName: string | null;
  droppedOut: boolean | null;
  groupId: string | null;
  groupName: string | null;
  averageRating: number | null;
  fellowEmail: string | null;
  gender: string | null;
  county: string | null;
  subCounty: string | null;
  students: GroupStudent[];
};

export type SchoolFellowDialogKind =
  | "replace"
  | "students"
  | "attendanceHistory"
  | "assignSupervisor";

export type SchoolFellowTableState = {
  openDialog: (kind: SchoolFellowDialogKind, fellow: SchoolFellowTableData) => void;
  openDetailsDialog: (fellow: SchoolFellowTableData) => void;
};

export const columns = ({
  state,
  role,
}: {
  state: SchoolFellowTableState;
  role: ImplementerRole;
}): ColumnDef<SchoolFellowTableData>[] => {
  return [
    {
      id: "checkbox",
      header: ({ table }) => (
        <Checkbox
          checked={
            table.getIsAllPageRowsSelected() ||
            (table.getIsSomePageRowsSelected() && "indeterminate")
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
      accessorKey: "fellowName",
      id: "Name",
      header: "Name",
    },
    {
      header: "Average Rating",
      meta: { priority: "secondary" },
      cell: ({ row }) => {
        const rating = row.original.averageRating ?? 0;
        return <DataTableRatingStars rating={rating} />;
      },
      id: "Average Rating",
    },
    {
      cell: ({ row }) =>
        row.original.droppedOut ? (
          <Badge variant="destructive">Inactive</Badge>
        ) : (
          <Badge variant="shamiri-green">Active</Badge>
        ),
      header: "Active Status",
      id: "Active Status",
    },
    {
      accessorKey: "groupName",
      header: "Group Name",
      id: "Group Name",
      meta: { priority: "tablet" },
    },
    {
      id: "Supervisor",
      header: "Supervisor",
      meta: { priority: "optional" },
      cell: ({ row }) => {
        return role === ImplementerRole.HUB_COORDINATOR || role === ImplementerRole.ADMIN ? (
          <div>{row.original.supervisorName}</div>
        ) : null;
      },
    },
    {
      header: "Phone Number",
      id: "Phone Number",
      meta: { priority: "tablet" },
      accessorFn: (row) => {
        try {
          return row.cellNumber && parsePhoneNumberWithError(row.cellNumber, "KE").formatNational();
        } catch {
          return row.cellNumber;
        }
      },
      cell: ({ row }) => {
        const raw = row.original.cellNumber;
        if (!raw) return <span className="text-shamiri-text-grey">—</span>;
        let href = `tel:${raw.replace(/\s+/g, "")}`;
        let label = raw;
        try {
          const parsed = parsePhoneNumberWithError(raw, "KE");
          href = parsed.getURI();
          label = parsed.formatNational();
        } catch {
          // Keep raw display if number cannot be parsed.
        }
        return (
          <a href={href} className="font-medium tabular-nums text-shamiri-new-blue hover:underline">
            {label}
          </a>
        );
      },
    },
    {
      id: "button",
      cell: ({ row }) => <FellowsDatatableMenu fellow={row.original} state={state} role={role} />,
      enableHiding: false,
    },
  ];
};
