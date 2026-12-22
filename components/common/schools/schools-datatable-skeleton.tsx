"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { DatatableSkeleton } from "#/components/common/build-skeleton-columns";
import { ImplementerRole } from "#/db/enums";

const BASE_COLUMNS: ColumnDef<unknown>[] = [
  { id: "School name", header: "School name" },
  { id: "County", header: "County" },
  { id: "Expected students", header: "Expected students" },
  { id: "Point supervisor", header: "Point supervisor" },
  { id: "Upcoming session", header: "Upcoming session" },
  { id: "Report submission", header: "Report submission" },
  { id: "Active status", header: "Active status" },
];

const FELLOW_COLUMNS: ColumnDef<unknown>[] = [
  { id: "School name", header: "School name" },
  { id: "County", header: "County" },
  { id: "Upcoming session", header: "Upcoming session" },
  { id: "Point supervisor", header: "Point supervisor" },
];

export default function SchoolsDatatableSkeleton({ role }: { role: ImplementerRole }) {
  return (
    <DatatableSkeleton columns={role === ImplementerRole.FELLOW ? FELLOW_COLUMNS : BASE_COLUMNS} />
  );
}
