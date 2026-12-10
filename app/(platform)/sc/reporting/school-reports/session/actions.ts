"use server";

import { format } from "date-fns";

import { currentSupervisor } from "#/app/auth";
import { db } from "#/db/client";
import { DISPLAY_DATE } from "#/lib/date-utils";

type SchoolReport = {
  id: string;
  schoolName: string;
  avgStudentBehaviour: number;
  avgAdminSupport: number;
  avgWorkload: number;
  session: {
    interventionSessionId: string;
    session: string;
    avgStudentBehaviour: number;
    avgAdminSupport: number;
    avgWorkload: number;
    sessionNotes: {
      kind: string;
      content: string;
      sessionNoteId: number;
    }[];
    sessionComments: {
      content: string;
      sessionCommentId: string;
      name: string;
      date: Date;
    }[];
    schoolName: string;
    date: string;
  }[];
};

type SchoolTally = SchoolReport & { count: number };

export async function loadSessionReport() {
  const supervisor = await currentSupervisor();

  if (!supervisor) {
    throw new Error("Unauthorised user");
  }

  const supervisorId = supervisor.profile.id;
  const sessions = await db.query.interventionSessionRating.findMany({
    where: (r, { eq }) => eq(r.supervisorId, supervisorId),
    with: {
      session: {
        with: {
          school: true,
          session: true,
          sessionNotes: true,
          sessionComments: {
            with: {
              user: { columns: { name: true } },
            },
          },
        },
      },
    },
    orderBy: (r, { asc }) => [asc(r.createdAt), asc(r.id)],
  });

  const groupedBySchool = sessions.reduce<SchoolTally[]>((acc, session) => {
    const schoolId = session?.session?.schoolId ?? "N/A";
    const schoolName = session?.session?.school?.schoolName || "N/A";

    let schoolGroup = acc.find((group) => group.id === schoolId);

    if (!schoolGroup) {
      schoolGroup = {
        id: schoolId,
        schoolName,
        avgStudentBehaviour: 0,
        avgAdminSupport: 0,
        avgWorkload: 0,
        session: [],
        count: 0,
      };
      acc.push(schoolGroup);
    }

    const sessionLabel =
      session.session?.session?.sessionLabel ||
      session.session?.session?.sessionName ||
      session.session?.sessionType ||
      session.session?.sessionName ||
      "N/A";

    schoolGroup.session.push({
      interventionSessionId: session.sessionId,
      session: sessionLabel,
      avgStudentBehaviour: session.studentBehaviorRating || 0,
      avgAdminSupport: session.adminSupportRating || 0,
      avgWorkload: session.workloadRating || 0,
      sessionNotes:
        session.session?.sessionNotes.map((note) => ({
          kind: note.kind,
          content: note.content,
          sessionNoteId: note.id,
        })) || [],
      schoolName: session.session?.school?.schoolName || "N/A",
      sessionComments:
        session.session?.sessionComments.map((comment) => ({
          content: comment.content,
          sessionCommentId: comment.id,
          name: comment.user?.name || "N/A",
          date: comment.createdAt,
        })) || [],
      date: format(session.session?.sessionDate, DISPLAY_DATE) || "N/A",
    });

    schoolGroup.avgStudentBehaviour += session.studentBehaviorRating || 0;
    schoolGroup.avgAdminSupport += session.adminSupportRating || 0;
    schoolGroup.avgWorkload += session.workloadRating || 0;
    schoolGroup.count++;

    return acc;
  }, []);

  return groupedBySchool.map(({ count, ...school }) => ({
    ...school,
    avgStudentBehaviour: Number.parseFloat((school.avgStudentBehaviour / count).toFixed(2)),
    avgAdminSupport: Number.parseFloat((school.avgAdminSupport / count).toFixed(2)),
    avgWorkload: Number.parseFloat((school.avgWorkload / count).toFixed(2)),
  }));
}

export type SessionReportType = Awaited<ReturnType<typeof loadSessionReport>>[number];
