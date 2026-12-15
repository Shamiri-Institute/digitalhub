"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { Pencil, Repeat, UserPlus } from "lucide-react";
import { useState } from "react";

import RenderParsedPhoneNumber from "#/components/common/render-parsed-phone-number";
import { RowActionsTrigger } from "#/components/common/row-actions-menu";
import DataTable from "#/components/data-table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem } from "#/components/ui/dropdown-menu";
import type { HubSchoolTeacher } from "../queries";
import { AddTeacherDialog, EditTeacherDialog, ReplaceTeacherDialog } from "./teacher-dialogs";

const columns: ColumnDef<HubSchoolTeacher>[] = [
  { accessorKey: "schoolName", header: "School", id: "School" },
  {
    id: "Teacher",
    header: "Teacher",
    accessorFn: (school) => school.teacher?.teacherName ?? "No teacher",
    cell: ({ row }) =>
      row.original.teacher?.teacherName ?? (
        <span className="text-shamiri-text-grey">No teacher</span>
      ),
  },
  { id: "Email", header: "Email", accessorFn: (school) => school.teacher?.teacherEmail ?? "" },
  {
    id: "Phone",
    header: "Phone",
    accessorFn: (school) => school.teacher?.cellNumber ?? "",
    cell: ({ row }) => RenderParsedPhoneNumber(row.original.teacher?.cellNumber ?? undefined),
  },
  { id: "Title", header: "Title", accessorFn: (school) => school.teacher?.title ?? "" },
  {
    id: "button",
    cell: ({ row }) => <TeacherMenu school={row.original} />,
    enableHiding: false,
  },
];

type OpenDialog = "add" | "edit" | "replace" | null;

function TeacherMenu({ school }: { school: HubSchoolTeacher }) {
  const [openDialog, setOpenDialog] = useState<OpenDialog>(null);
  const { teacher } = school;
  const dialogProps = (dialog: OpenDialog) => ({
    open: openDialog === dialog,
    onOpenChange: (open: boolean) => setOpenDialog(open ? dialog : null),
    school,
  });

  return (
    <>
      <DropdownMenu>
        <RowActionsTrigger label={`Actions for ${school.schoolName}`} />
        <DropdownMenuContent align="end">
          {teacher ? (
            <>
              <DropdownMenuItem onClick={() => setOpenDialog("edit")}>
                <Pencil className="mr-2 h-4 w-4" />
                Edit teacher
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setOpenDialog("replace")}>
                <Repeat className="mr-2 h-4 w-4" />
                Replace teacher
              </DropdownMenuItem>
            </>
          ) : (
            <DropdownMenuItem onClick={() => setOpenDialog("add")}>
              <UserPlus className="mr-2 h-4 w-4" />
              Add teacher
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      {teacher ? (
        <>
          <EditTeacherDialog {...dialogProps("edit")} teacher={teacher} />
          <ReplaceTeacherDialog {...dialogProps("replace")} teacher={teacher} />
        </>
      ) : (
        <AddTeacherDialog {...dialogProps("add")} />
      )}
    </>
  );
}

export default function TeachersTable({ schools }: { schools: HubSchoolTeacher[] }) {
  return (
    <DataTable
      data={schools}
      columns={columns}
      className="data-table data-table-action bg-white"
      emptyStateMessage="No schools in your hub"
      getRowCanExpand={() => false}
      title="School teachers"
      description="Each school has one teacher who refers its students. Replacing a teacher removes their access; the school's referrals stay with the school."
      disablePagination
      editColumns={false}
    />
  );
}
