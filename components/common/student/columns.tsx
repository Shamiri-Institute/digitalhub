"use client";

import type { ImplementerRole } from "#/db/enums";
import type {
  fellow,
  interventionGroup,
  interventionSession,
  school,
  sessionName,
  student,
  studentAttendance,
  studentGroupTransferTrail,
} from "#/db/schema";
import type { ColumnDef } from "@tanstack/react-table";
import { format } from "date-fns";
import { parsePhoneNumberWithError } from "libphonenumber-js";
import StudentsDataTableMenu from "#/components/common/student/students-datatable-menu";
import SessionHistoryWidget from "#/components/common/supervisor/sessions-history-widget";
import { Badge } from "#/components/ui/badge";
import { Checkbox } from "#/components/ui/checkbox";
import { sortBy } from "#/lib/table-view";
import { wrapColumnHeader } from "#/lib/utils";
import { DISPLAY_DATE } from "#/lib/date-utils";

type GroupSummary = Pick<typeof interventionGroup.$inferSelect, "id" | "groupName"> & {
  leader: Pick<typeof fellow.$inferSelect, "id" | "fellowName">;
};

// The row shape `SchoolStudentsPage` builds for this table.
export type SchoolStudentTableData = Pick<
  typeof student.$inferSelect,
  | "id"
  | "createdAt"
  | "archivedAt"
  | "studentName"
  | "visibleId"
  | "schoolId"
  | "admissionNumber"
  | "yearOfBirth"
  | "gender"
  | "form"
  | "stream"
  | "phoneNumber"
  | "droppedOut"
  | "assignedGroupId"
  | "questionnaireType"
> & {
  clinicalCases: { id: string; sessionsCount: number }[];
  studentAttendances: (Pick<
    typeof studentAttendance.$inferSelect,
    "id" | "studentId" | "attended" | "absenceReason" | "comments" | "sessionId"
  > & {
    session: Pick<typeof interventionSession.$inferSelect, "sessionDate"> & {
      session: Pick<typeof sessionName.$inferSelect, "sessionName"> | null;
    };
    group: Pick<typeof interventionGroup.$inferSelect, "groupName"> | null;
  })[];
  assignedGroup: GroupSummary | null;
  school:
    | (typeof school.$inferSelect & {
        interventionSessions: (typeof interventionSession.$inferSelect & {
          session: typeof sessionName.$inferSelect | null;
        })[];
      })
    | null;
  studentGroupTransferTrail: (Pick<
    typeof studentGroupTransferTrail.$inferSelect,
    "id" | "createdAt" | "updatedAt" | "studentId" | "currentGroupId" | "fromGroupId"
  > & { fromGroup: GroupSummary | null })[];
};

export type StudentDialogKind =
  | "edit"
  | "markAttendance"
  | "attendanceHistory"
  | "reportingNotes"
  | "groupTransferHistory"
  | "moveSchool"
  | "dropout"
  | "archive";

export const columns = (state: {
  openDialog: (kind: StudentDialogKind, student: SchoolStudentTableData) => void;
  role: ImplementerRole;
  sessions: (typeof interventionSession.$inferSelect)[];
}): ColumnDef<SchoolStudentTableData>[] => [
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
    accessorKey: "studentName",
    header: () => wrapColumnHeader("Student Name"),
    id: "Student Name",
  },
  {
    accessorKey: "assignedGroup.groupName",
    header: () => wrapColumnHeader("Group Name"),
    id: "Group Name",
  },
  {
    header: () => wrapColumnHeader("Attendance history"),
    id: "Attendance history",
    cell: ({ row }) => {
      const attendances = state.sessions.map((session) => {
        const attendance = row.original.studentAttendances.find((x) => x.sessionId === session?.id);
        return {
          id: attendance?.id,
          attended: attendance?.attended ?? null,
          sessionId: attendance?.sessionId,
          absenceReason: attendance?.absenceReason ?? "",
          absenceComments: attendance?.comments ?? "",
          sessionType: session.sessionType ?? null,
          sessionOccurred: session.occurred,
          sessionDate: session.sessionDate,
        };
      });
      return <SessionHistoryWidget attendedSessions={attendances} />;
    },
  },
  {
    header: () => wrapColumnHeader("Shamiri ID"),
    id: "Shamiri ID",
    accessorKey: "visibleId",
  },
  {
    accessorFn: (row) => row.yearOfBirth && `${new Date().getFullYear() - row.yearOfBirth} yrs`,
    header: "Age",
    meta: { numeric: true },
    id: "Age",
  },
  {
    header: () => wrapColumnHeader("Clinical Sessions"),
    meta: { numeric: true },
    id: "Clinical Sessions",
    accessorFn: (row) => row.clinicalCases?.reduce((acc, val) => acc + val.sessionsCount, 0),
  },
  {
    header: "Gender",
    id: "Gender",
    accessorKey: "gender",
  },
  {
    header: () => wrapColumnHeader("Contact no."),
    id: "Contact no.",
    accessorFn: (row) => {
      try {
        return row.phoneNumber && parsePhoneNumberWithError(row.phoneNumber, "KE").formatNational();
      } catch {
        return row.phoneNumber;
      }
    },
  },
  {
    header: () => wrapColumnHeader("Admission number"),
    id: "Admission number",
    accessorKey: "admissionNumber",
  },
  {
    header: "Questionnaire",
    id: "Questionnaire",
    accessorFn: (row) => row.questionnaireType ?? "None",
  },
  {
    header: "Stream",
    id: "Stream",
    accessorKey: "stream",
  },
  {
    header: "Grade/Form",
    id: "Grade/Form",
    accessorKey: "form",
  },
  {
    header: "Status",
    id: "Status",
    cell: ({ row }) =>
      row.original.archivedAt || row.original.droppedOut ? (
        <Badge variant="destructive">Inactive</Badge>
      ) : (
        <Badge variant="shamiri-green">Active</Badge>
      ),
  },
  {
    header: () => wrapColumnHeader("Date added"),
    id: "Date added",
    accessorFn: (row) => format(row.createdAt, DISPLAY_DATE),
    sortingFn: sortBy((student) => student.createdAt),
  },
  {
    id: "button",
    cell: ({ row }) => <StudentsDataTableMenu student={row.original} state={state} />,
    enableHiding: false,
  },
];
