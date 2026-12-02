"use server";

import { and, eq, inArray, isNotNull, isNull, ne, or, type SQL } from "drizzle-orm";
import { refresh, revalidatePath } from "next/cache";
import type { z } from "zod";

import {
  MarkSessionOccurrenceSchema,
  RescheduleSessionSchema,
  ScheduleNewSessionSchema,
  SessionRatingsSchema,
} from "#/components/common/session/schema";
import { db } from "#/db/client";
import { ImplementerRole, SessionStatus } from "#/db/enums";
import {
  hub as hubTable,
  interventionGroup,
  interventionSession,
  interventionSessionRating,
  school,
  sessionComment,
  student,
  studentAttendance,
} from "#/db/schema";
import { getActiveProjectId } from "#/lib/active-project-id";
import { clinicalCasesCountExtras, fetchScheduleSupervisors } from "#/lib/actions/schedule-data";
import { NotFoundError, requireAuthRole } from "#/lib/auth/require-auth-role";
import {
  requireHubRole,
  requireSchoolInHub,
  supervisedFellowIds,
} from "#/lib/auth/require-hub-role";
import { objectId } from "#/lib/crypto";
import { requireEvaluationEditable } from "#/lib/evaluation-edit-window";

function requireHubCoordinatorOrSupervisor() {
  return requireHubRole(ImplementerRole.HUB_COORDINATOR, ImplementerRole.SUPERVISOR);
}

async function findSessionWithSchoolOrThrow(id: string) {
  const session = await db.query.interventionSession.findFirst({
    where: (s, { eq }) => eq(s.id, id),
    with: { school: true, session: true },
  });
  if (!session) {
    throw new NotFoundError("Session");
  }
  return session;
}

function requireSessionInCallerHub(session: { hubId: string }, callerHubId: string) {
  if (session.hubId !== callerHubId) {
    throw new NotFoundError("Session");
  }
}

const sessionNotOccurred = eq(interventionSession.occurred, false);
const sessionNotCancelled = or(
  isNull(interventionSession.status),
  ne(interventionSession.status, SessionStatus.Cancelled),
);

/** `from` refuses the change when another tab moved the session after the caller read it. */
async function updateSessionOrThrow(
  id: string,
  values: Partial<typeof interventionSession.$inferInsert>,
  from: SQL | undefined,
) {
  const updated = await db
    .update(interventionSession)
    .set(values)
    .where(and(eq(interventionSession.id, id), from))
    .returning({ id: interventionSession.id });
  if (updated.length === 0) {
    throw new Error("This session changed since you opened it. Reload the page and try again.");
  }
}

export async function createNewSession(data: z.infer<typeof ScheduleNewSessionSchema>) {
  try {
    const { hubId: callerHubId } = await requireHubCoordinatorOrSupervisor();
    const parsedData = ScheduleNewSessionSchema.parse(data);
    const hubSessionType = await db.query.sessionName.findFirst({
      where: (s, { eq }) => eq(s.id, parsedData.sessionId),
      with: { hub: true },
    });

    if (!hubSessionType) {
      throw new Error("Session type not found.");
    }

    const { hub } = hubSessionType;
    if (hub.id !== callerHubId) {
      throw new Error("Session type not found.");
    }
    if (parsedData.schoolId) {
      await requireSchoolInHub(parsedData.schoolId, callerHubId);
    }
    const isHubSession =
      hubSessionType.sessionType === "SUPERVISION" ||
      hubSessionType.sessionType === "TRAINING" ||
      hubSessionType.sessionType === "SPECIAL";
    const { schoolId } = parsedData;
    if (!isHubSession && !schoolId) {
      throw new Error("A school is required for this session type.");
    }
    const clash = await db.transaction(async (tx) => {
      // Two schedules of one session each found no session before either inserted. Locking the
      // hub or school the session belongs to makes the second wait and then find the first.
      if (isHubSession) {
        await tx
          .select({ id: hubTable.id })
          .from(hubTable)
          .where(eq(hubTable.id, hub.id))
          .for("no key update");
        const existingSession = await tx.query.interventionSession.findFirst({
          where: (s, { and, eq }) =>
            and(eq(s.hubId, hub.id), eq(s.sessionId, parsedData.sessionId)),
        });
        if (existingSession) {
          return { existingSession, message: "This session already exists for this hub" };
        }
      } else if (schoolId) {
        await tx
          .select({ id: school.id })
          .from(school)
          .where(eq(school.id, schoolId))
          .for("no key update");
        const existingSession = await tx.query.interventionSession.findFirst({
          where: (s, { and, eq }) =>
            and(eq(s.schoolId, schoolId), eq(s.sessionId, parsedData.sessionId)),
          with: { school: true },
        });
        if (existingSession) {
          return {
            existingSession,
            message: `This session already exists for ${existingSession.school?.schoolName}`,
          };
        }
      }
      await tx.insert(interventionSession).values({
        id: objectId("isess"),
        sessionId: parsedData.sessionId,
        sessionDate: parsedData.sessionDate,
        yearOfImplementation: parsedData.sessionDate.getFullYear() || new Date().getFullYear(),
        schoolId: schoolId !== "" ? schoolId : undefined,
        occurred: false,
        projectId: hubSessionType.hub.projectId,
        hubId: hub.id,
        venue: parsedData.venue,
      });
      return null;
    });
    if (clash) {
      return { success: false, data: clash.existingSession, message: clash.message };
    }
    refresh();

    return {
      success: true,
      message: "Successfully scheduled new session.",
    };
  } catch (error: unknown) {
    console.error(error);
    return {
      success: false,
      message: "Something went wrong while scheduling a new session",
    };
  }
}

export async function cancelSession(id: string) {
  try {
    const caller = await requireHubCoordinatorOrSupervisor();
    const session = await findSessionWithSchoolOrThrow(id);
    requireSessionInCallerHub(session, caller.hubId);

    if (
      caller.role === ImplementerRole.SUPERVISOR &&
      session.school?.assignedSupervisorId !== caller.profileId
    ) {
      throw new Error(`You are not assigned to ${session.school?.schoolName}`);
    }

    if (session.occurred) {
      throw new Error("This session has already occurred, so it cannot be cancelled.");
    }

    await updateSessionOrThrow(id, { status: "Cancelled" }, sessionNotOccurred);
    refresh();

    return {
      success: true,
      message: "Successfully cancelled session.",
    };
  } catch (error: unknown) {
    console.error(error);
    return {
      success: false,
      message: (error as Error)?.message ?? "An error occurred while marking attendance.",
    };
  }
}

export async function rescheduleSession(id: string, data: z.infer<typeof RescheduleSessionSchema>) {
  try {
    const caller = await requireHubCoordinatorOrSupervisor();
    const parsedData = RescheduleSessionSchema.parse(data);

    const session = await findSessionWithSchoolOrThrow(id);
    requireSessionInCallerHub(session, caller.hubId);

    if (
      caller.role === ImplementerRole.SUPERVISOR &&
      session.school?.assignedSupervisorId !== caller.profileId
    ) {
      throw new Error(`You are not assigned to ${session.school?.schoolName}`);
    }

    if (session.occurred) {
      throw new Error("This session has already occurred, so it cannot be rescheduled.");
    }

    await updateSessionOrThrow(
      id,
      { sessionDate: parsedData.sessionDate, status: "Rescheduled" },
      sessionNotOccurred,
    );
    refresh();

    return {
      success: true,
      message: "Successfully rescheduled session.",
    };
  } catch (error: unknown) {
    console.error(error);
    return {
      success: false,
      message: (error as Error)?.message ?? "An error occurred while marking attendance.",
    };
  }
}

export async function submitQualitativeFeedback({
  notes,
  sessionId,
}: {
  notes: string;
  sessionId: string;
}) {
  try {
    const { userId, hubId } = await requireHubRole(ImplementerRole.SUPERVISOR);
    requireSessionInCallerHub(await findSessionWithSchoolOrThrow(sessionId), hubId);

    await db.insert(sessionComment).values({
      sessionId,
      content: notes,
      userId,
    });
    revalidatePath("/sc/reporting/school-reports/session");
    return { success: true, message: "Notes submitted successfully" };
  } catch (error) {
    console.error(error);
    return { success: false, message: "Something went wrong" };
  }
}

export async function submitSessionRatings(data: z.infer<typeof SessionRatingsSchema>) {
  try {
    const { profileId: supervisorId, hubId: supervisorHubId } = await requireHubRole(
      ImplementerRole.SUPERVISOR,
    );

    const {
      studentBehaviorRating,
      workloadRating,
      adminSupportRating,
      positiveHighlights,
      challenges,
      recommendations,
      sessionId,
      headcount,
    } = SessionRatingsSchema.parse(data);

    const session = await findSessionWithSchoolOrThrow(sessionId);
    requireSessionInCallerHub(session, supervisorHubId);

    if (session.school?.assignedSupervisorId !== supervisorId) {
      throw new Error(`You are not assigned to ${session.school?.schoolName}`);
    }
    const savedRating = await db.query.interventionSessionRating.findFirst({
      where: (r, { and, eq }) => and(eq(r.sessionId, sessionId), eq(r.supervisorId, supervisorId)),
      columns: { createdAt: true },
    });
    requireEvaluationEditable(savedRating, new Date());

    const rating = {
      sessionId,
      supervisorId,
      studentBehaviorRating,
      workloadRating,
      adminSupportRating,
      positiveHighlights,
      challenges,
      recommendations,
      headcount,
    };
    await db
      .insert(interventionSessionRating)
      .values({ id: objectId("isr"), ...rating })
      .onConflictDoUpdate({
        target: [interventionSessionRating.sessionId, interventionSessionRating.supervisorId],
        set: { ...rating, updatedAt: new Date() },
      });
    refresh();

    return {
      success: true,
      message: "Successfully submitted session ratings.",
    };
  } catch (error: unknown) {
    console.error(error);
    return {
      success: false,
      message: (error as Error)?.message ?? "An error occurred while submitting session ratings.",
    };
  }
}

export async function markSessionOccurrence(data: z.infer<typeof MarkSessionOccurrenceSchema>) {
  try {
    const { role, profileId, hubId } = await requireHubCoordinatorOrSupervisor();
    const parsedData = MarkSessionOccurrenceSchema.parse(data);

    const session = await findSessionWithSchoolOrThrow(parsedData.sessionId);
    requireSessionInCallerHub(session, hubId);

    if (session.sessionDate > new Date()) {
      throw new Error("This session's date has not arrived yet. Please check the date and time.");
    }

    const schoolSessionTypes = ["INTERVENTION", "DATA_COLLECTION", "CLINICAL"];
    const venueSessionTypes = ["SUPERVISION", "TRAINING"];
    if (
      session.session &&
      schoolSessionTypes.includes(session.session?.sessionType) &&
      session.school?.assignedSupervisorId !== profileId &&
      role === ImplementerRole.SUPERVISOR
    ) {
      throw new Error(
        `Something went wrong. You are not assigned to ${session.school?.schoolName}`,
      );
    }
    if (
      session.session &&
      venueSessionTypes.includes(session.session?.sessionType) &&
      role === ImplementerRole.SUPERVISOR
    ) {
      throw new Error("Something went wrong. You are not authorized to perform this action.");
    }
    if (!session.session) {
      throw new Error(
        `Something went wrong. Session details not found ${session.school?.schoolName}`,
      );
    }

    if (session.occurred) {
      throw new Error(
        "This session has already been marked as occurred. Contact support to change it.",
      );
    }
    const occurred = parsedData.occurrence === "attended";
    if (occurred && session.status === SessionStatus.Cancelled) {
      throw new Error("This session has been cancelled, so it cannot be marked as occurred.");
    }

    await updateSessionOrThrow(
      parsedData.sessionId,
      { occurred },
      and(sessionNotOccurred, occurred ? sessionNotCancelled : undefined),
    );
    refresh();

    return {
      success: true,
      message: "Successfully updated session occurrence",
    };
  } catch (error: unknown) {
    console.error(error);
    return {
      success: false,
      message: (error as Error)?.message ?? "An error occurred while marking attendance.",
    };
  }
}

/**
 * Throws unless the caller may see the session: an admin of the implementer that runs its hub in
 * the active project, a supervisor or hub coordinator of its hub, or a fellow who leads a group at its school.
 * `callerGroups` keeps the groups the caller works with: a fellow's own, a supervisor's fellows', or
 * every group when undefined.
 */
async function requireSessionVisibleToCaller(sessionId: string) {
  const membership = await requireAuthRole(
    ImplementerRole.FELLOW,
    ImplementerRole.SUPERVISOR,
    ImplementerRole.HUB_COORDINATOR,
    ImplementerRole.ADMIN,
  );
  const session = await findSessionWithSchoolOrThrow(sessionId);
  const sessionHubId = session.hubId;
  if (membership.role === ImplementerRole.ADMIN) {
    const activeProjectId = await getActiveProjectId();
    const sessionHub = await db.query.hub.findFirst({
      where: (h, { and, eq }) =>
        and(
          eq(h.id, sessionHubId),
          eq(h.implementerId, membership.implementerId),
          eq(h.projectId, activeProjectId),
        ),
      columns: { id: true },
    });
    if (!sessionHub) {
      throw new NotFoundError("Session");
    }
    return { membership, callerGroups: undefined, sessionHubId };
  }
  if (membership.role === ImplementerRole.FELLOW) {
    const fellowId = membership.identifier;
    const ledGroup =
      fellowId && session.schoolId
        ? await db.query.interventionGroup.findFirst({
            where: (g, { and, eq }) =>
              and(eq(g.schoolId, session.schoolId ?? ""), eq(g.leaderId, fellowId)),
            columns: { id: true },
          })
        : undefined;
    if (!fellowId || !ledGroup) {
      throw new NotFoundError("Session");
    }
    return { membership, callerGroups: eq(interventionGroup.leaderId, fellowId), sessionHubId };
  }
  const { role, profileId, hubId } = await requireHubCoordinatorOrSupervisor();
  requireSessionInCallerHub(session, hubId);
  const callerGroups =
    role === ImplementerRole.SUPERVISOR
      ? inArray(interventionGroup.leaderId, supervisedFellowIds(profileId))
      : undefined;
  return { membership, callerGroups, sessionHubId };
}

function sessionAttendances(sessionId: string, callerGroups: SQL | undefined) {
  return db.query.studentAttendance.findMany({
    where: (a, { and, eq, inArray }) =>
      and(
        eq(a.sessionId, sessionId),
        callerGroups
          ? inArray(
              a.studentId,
              db
                .select({ id: student.id })
                .from(student)
                .innerJoin(interventionGroup, eq(interventionGroup.id, student.assignedGroupId))
                .where(callerGroups),
            )
          : undefined,
      ),
    columns: {
      id: true,
      studentId: true,
      attended: true,
      absenceReason: true,
      comments: true,
      sessionId: true,
    },
  });
}

export async function fetchSessionAttendances(sessionId: string) {
  const { callerGroups } = await requireSessionVisibleToCaller(sessionId);
  return sessionAttendances(sessionId, callerGroups);
}

/** Students of the caller's groups at the session's school, with their attendance. */
export async function fetchSessionStudentAttendance(sessionId: string) {
  const { callerGroups } = await requireSessionVisibleToCaller(sessionId);
  const groupIds = db
    .select({ id: interventionGroup.id })
    .from(interventionGroup)
    .innerJoin(interventionSession, eq(interventionSession.schoolId, interventionGroup.schoolId))
    .where(and(eq(interventionSession.id, sessionId), callerGroups));
  const [students, attendances] = await Promise.all([
    db.query.student.findMany({
      where: (st, { inArray }) => inArray(st.assignedGroupId, groupIds),
      columns: {
        id: true,
        assignedGroupId: true,
        studentName: true,
        visibleId: true,
        admissionNumber: true,
        yearOfBirth: true,
      },
      extras: clinicalCasesCountExtras,
      orderBy: (st, { asc }) => asc(st.id),
    }),
    sessionAttendances(sessionId, callerGroups),
  ]);
  return { students, attendances };
}

export async function fetchSessionSupervisors(sessionId: string) {
  const { membership, sessionHubId } = await requireSessionVisibleToCaller(sessionId);
  if (membership.role !== ImplementerRole.ADMIN) {
    throw new NotFoundError("Session");
  }
  return fetchScheduleSupervisors([sessionHubId], eq(interventionSession.id, sessionId));
}

export async function countSessionGroupAttendance(sessionId: string, fellowId: string) {
  const { membership } = await requireSessionVisibleToCaller(sessionId);
  if (membership.role === ImplementerRole.FELLOW && membership.identifier !== fellowId) {
    throw new Error("Unauthorized: fellows may only count their own group attendance");
  }
  return db.$count(
    studentAttendance,
    and(
      eq(studentAttendance.sessionId, sessionId),
      eq(studentAttendance.fellowId, fellowId),
      isNotNull(studentAttendance.attended),
    ),
  );
}
