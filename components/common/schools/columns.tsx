"use client";

import type { ImplementerRole } from "#/db/enums";
import type { ColumnDef } from "@tanstack/react-table";
import { isAfter } from "date-fns";
import Link from "next/link";
import type { fetchSchoolsTableRows } from "#/components/common/schools/queries";
import RenderParsedPhoneNumber from "#/components/common/render-parsed-phone-number";
import SchoolTableDropdown from "#/components/common/schools/school-table-dropdown";
import { Badge } from "#/components/ui/badge";
import { sortBy } from "#/lib/table-view";
import { sessionDisplayName } from "#/lib/utils";
import { formatCalendarDate } from "#/lib/date-utils";

export type SchoolsTableData = Awaited<ReturnType<typeof fetchSchoolsTableRows>>[number];

export type SchoolDialogKind = "edit" | "pointSupervisor" | "dropout" | "undoDropout";

export type SchoolTableState = {
  openDialog: (kind: SchoolDialogKind, school: SchoolsTableData) => void;
};

function nextUpcomingSession(school: SchoolsTableData) {
  return school.interventionSessions
    .filter((session) => isAfter(session.sessionDate, new Date()))
    .toSorted((a, b) => a.sessionDate.getTime() - b.sessionDate.getTime())[0];
}

function schoolBaseRoute(role: ImplementerRole) {
  switch (role) {
    case "ADMIN":
      return "/admin/schools";
    case "HUB_COORDINATOR":
      return "/hc/schools";
    case "SUPERVISOR":
      return "/sc/schools";
    case "FELLOW":
      return "/fel/schools";
    default:
      return null;
  }
}

export const columns = ({
  role,
  state,
}: {
  role: ImplementerRole;
  state: SchoolTableState;
}): ColumnDef<SchoolsTableData>[] => {
  const baseRoute = schoolBaseRoute(role);
  const defaultColumns: ColumnDef<SchoolsTableData>[] = [
    {
      accessorKey: "schoolName",
      header: "School name",
      id: "School name",
      meta: { cellClassName: "max-w-[9.5rem] sm:max-w-64" },
      cell: ({ row }) => {
        const name = row.original.schoolName;
        if (!baseRoute) {
          return <span className="block truncate font-medium text-shamiri-black">{name}</span>;
        }
        return (
          <Link
            href={`${baseRoute}/${row.original.visibleId}/sessions`}
            prefetch={false}
            className="inline-flex min-h-10 max-w-full items-center py-1 font-medium text-shamiri-black transition-colors hover:text-shamiri-new-blue hover:underline"
          >
            <span className="truncate">{name}</span>
          </Link>
        );
      },
    },
    {
      header: "School ID",
      id: "School ID",
      accessorKey: "visibleId",
      meta: { priority: "optional" },
    },
    {
      accessorKey: "schoolCounty",
      header: "County",
      id: "County",
      meta: { priority: "secondary" },
    },
    {
      accessorKey: "schoolSubCounty",
      header: "Sub - county",
      id: "Sub - county",
      meta: { priority: "optional" },
    },
    {
      header: "Point teacher",
      accessorKey: "pointPersonName",
      id: "Point teacher",
      meta: { priority: "optional" },
    },
    {
      header: "Point teacher phone no.",
      id: "Point teacher phone no.",
      accessorKey: "pointPersonPhone",
      accessorFn: (row) => RenderParsedPhoneNumber(row.pointPersonPhone ?? undefined),
      // An invalid number renders as a warning element, not text.
      enableSorting: false,
      meta: { priority: "optional" },
    },
    {
      accessorKey: "numbersExpected",
      header: "Expected students",
      meta: { numeric: true },
      id: "Expected number of students",
    },
    {
      accessorFn: (row) => row.assignedSupervisor?.supervisorName,
      header: "Point supervisor",
      id: "Point supervisor",
      meta: { priority: "tablet" },
    },
    {
      header: "Point supervisor phone no.",
      id: "Point supervisor phone no.",
      accessorFn: (row) => RenderParsedPhoneNumber(row.assignedSupervisor?.cellNumber ?? undefined),
      // An invalid number renders as a warning element, not text.
      enableSorting: false,
      meta: { priority: "optional" },
    },
    {
      header: "Point supervisor email",
      id: "Point supervisor email",
      accessorFn: (row) => row.assignedSupervisor?.supervisorEmail,
      meta: { priority: "optional" },
    },
    {
      header: "Upcoming session",
      id: "Upcoming session",
      meta: { priority: "secondary" },
      accessorFn: (row) => {
        const firstUpcoming = nextUpcomingSession(row);
        if (firstUpcoming) {
          return `${sessionDisplayName(firstUpcoming.session?.sessionName)} - ${formatCalendarDate(
            firstUpcoming.sessionDate,
          )}`;
        }
        return null;
      },
      sortingFn: sortBy((school) => nextUpcomingSession(school)?.sessionDate),
    },
    {
      header: "Report submission",
      id: "Report submission",
      meta: { priority: "secondary" },
      cell: ({ row }) => {
        const sessions = row.original.interventionSessions
          .filter((session) => {
            return session.occurred;
          })
          .toSorted((a, b) => {
            return a.sessionDate.getTime() - b.sessionDate.getTime();
          });

        if (sessions.length > 0) {
          const recent = sessions[sessions.length - 1];
          if (recent && recent.sessionRatingsCount > 0) {
            return (
              <Badge variant="shamiri-green">
                {`${sessionDisplayName(recent.session?.sessionName)} - Report submitted`}
              </Badge>
            );
          }
          return (
            <Badge variant="destructive">
              {`${sessionDisplayName(recent?.session?.sessionName)} - Not submitted`}
            </Badge>
          );
        }
        return <Badge variant="destructive">No report submitted</Badge>;
      },
    },
    {
      header: "Date added",
      id: "Date added",
      meta: { priority: "optional" },
      accessorFn: (row) => formatCalendarDate(row.createdAt),
      sortingFn: sortBy((school) => school.createdAt),
    },
    {
      header: "Type",
      id: "Type",
      accessorKey: "schoolType",
      meta: { priority: "optional" },
    },
    {
      header: "Active status",
      meta: { priority: "tablet" },
      cell: ({ row }) =>
        row.original.archivedAt || row.original.droppedOut ? (
          <Badge variant="destructive">Inactive</Badge>
        ) : (
          <Badge variant="shamiri-green">Active</Badge>
        ),
    },
    {
      id: "button",
      cell: ({ row }) => <SchoolTableDropdown schoolRow={row.original} role={role} state={state} />,
      enableHiding: false,
    },
  ];

  return defaultColumns.filter((column) => {
    if (role === "FELLOW") {
      const ids = ["Point teacher", "Point teacher phone no.", "Report submission"];
      return column.id && !ids.includes(column.id);
    }

    return column;
  });
};
