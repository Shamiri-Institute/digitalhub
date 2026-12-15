"use server";

import { and, eq } from "drizzle-orm";
import { refresh } from "next/cache";
import { currentSupervisor } from "#/app/auth";
import { db } from "#/db/client";
import { clinicalScreeningInfo, student, triageEvent } from "#/db/schema";
import { supervisedFellowIds } from "#/lib/auth/require-hub-role";

export type TriageEventForSupervisor = Awaited<
  ReturnType<typeof getTriageEventsForSupervisor>
>[number];

export type FellowForSupervisor = { id: string; fellowName: string | null };

export async function getFellowsForSupervisor(): Promise<FellowForSupervisor[]> {
  const supervisor = await currentSupervisor();
  if (!supervisor?.profile) throw new Error("Unauthorised");
  const supervisorId = supervisor.profile.id;

  return db.query.fellow.findMany({
    where: (f, { inArray }) => inArray(f.id, supervisedFellowIds(supervisorId)),
    columns: { id: true, fellowName: true },
    orderBy: (f, { asc }) => asc(f.fellowName),
  });
}

export async function getTriageEventsForSupervisor() {
  const supervisor = await currentSupervisor();
  if (!supervisor?.profile) throw new Error("Unauthorised");
  const supervisorId = supervisor.profile.id;

  const events = await db.query.triageEvent.findMany({
    where: (t, { or, inArray, eq }) =>
      or(
        inArray(t.fellowId, supervisedFellowIds(supervisorId)),
        eq(t.referredSupervisorId, supervisorId),
      ),
    with: {
      student: {
        columns: { id: true, visibleId: true, studentName: true, schoolId: true },
        with: { school: { columns: { schoolName: true } } },
      },
      fellow: { columns: { fellowName: true, supervisorId: true } },
      session: {
        columns: { sessionDate: true, sessionName: true, sessionType: true },
        with: { session: { columns: { sessionLabel: true } } },
      },
      referredSupervisor: { columns: { supervisorName: true } },
      reviewedBy: { columns: { name: true } },
    },
    orderBy: (t, { desc }) => desc(t.createdAt),
  });

  const studentIds = Array.from(new Set(events.map((e) => e.studentId)));

  const cases =
    studentIds.length === 0
      ? []
      : await db.query.clinicalScreeningInfo.findMany({
          where: (c, { inArray }) => inArray(c.studentId, studentIds),
          columns: { studentId: true, id: true },
        });
  const casesByStudent = new Map(cases.map((c) => [c.studentId, c.id]));

  return events.map((e) => ({
    ...e,
    clinicalCaseExists: casesByStudent.has(e.studentId),
    viewSection:
      e.referredSupervisorId === supervisorId && !casesByStudent.has(e.studentId) && !e.reviewedAt
        ? ("requires_action" as const)
        : ("fellow_activity" as const),
    daysSince: Math.floor((Date.now() - e.createdAt.getTime()) / 86_400_000),
  }));
}

export async function getTriageDashboardStats() {
  const supervisor = await currentSupervisor();
  if (!supervisor?.profile) throw new Error("Unauthorised");
  const supervisorId = supervisor.profile.id;

  const weekStart = new Date();
  weekStart.setDate(weekStart.getDate() - weekStart.getDay());
  weekStart.setHours(0, 0, 0, 0);

  const [events, cases] = await Promise.all([
    db.query.triageEvent.findMany({
      where: (t, { or, inArray, eq }) =>
        or(
          inArray(t.fellowId, supervisedFellowIds(supervisorId)),
          eq(t.referredSupervisorId, supervisorId),
        ),
      columns: {
        studentId: true,
        referredSupervisorId: true,
        riskScreenOutcome: true,
        reviewedAt: true,
        createdAt: true,
      },
    }),
    db.query.clinicalScreeningInfo.findMany({
      where: (c, { eq }) => eq(c.currentSupervisorId, supervisorId),
      columns: { studentId: true },
    }),
  ]);

  const caseStudentIds = new Set(cases.map((c) => c.studentId));

  const unactionedEscalations = events.filter(
    (e) =>
      e.referredSupervisorId === supervisorId && !caseStudentIds.has(e.studentId) && !e.reviewedAt,
  );

  return {
    unactionedCount: unactionedEscalations.length,
    overdueCount: unactionedEscalations.filter((e) => {
      const days = Math.floor((Date.now() - e.createdAt.getTime()) / 86_400_000);
      return days > 3;
    }).length,
    triageThisWeek: events.filter((e) => e.createdAt >= weekStart).length,
    riskPositiveThisWeek: events.filter(
      (e) => e.riskScreenOutcome === "ANY_YES" && e.createdAt >= weekStart,
    ).length,
  };
}

export async function createClinicalCaseFromTriage(triageEventId: string, pseudonym: string) {
  const supervisor = await currentSupervisor();
  if (!supervisor?.profile) return { success: false, message: "Unauthorised" };
  const supervisorId = supervisor.profile.id;

  const event = await db.query.triageEvent.findFirst({
    where: (t, { eq }) => eq(t.id, triageEventId),
    with: { student: { columns: { schoolId: true } } },
  });
  if (!event) return { success: false, message: "Triage event not found." };

  if (event.referredSupervisorId !== supervisorId) return { success: false, message: "Forbidden" };

  const schoolId = event.student.schoolId;
  if (!schoolId) return { success: false, message: "Student has no school assigned." };

  const created = await db.transaction(async (tx) => {
    // Two cases opened from one student's triage at once each found no case before either
    // inserted. Locking the student makes the second wait and then find the first.
    await tx
      .select({ id: student.id })
      .from(student)
      .where(eq(student.id, event.studentId))
      .for("no key update");
    const existing = await tx.query.clinicalScreeningInfo.findFirst({
      where: (c, { eq }) => eq(c.studentId, event.studentId),
      columns: { id: true },
    });
    if (existing) return false;

    await tx.insert(clinicalScreeningInfo).values({
      studentId: event.studentId,
      currentSupervisorId: supervisorId,
      initialReferredFrom: event.fellowId,
      initialReferredFromSpecified: "fellow",
      sessionWhenCaseIsFlaggedId: event.sessionId,
      pseudonym: pseudonym.trim(),
      flagged: false,
      riskStatus: event.riskScreenOutcome === "ANY_YES" ? "High" : "No",
      caseStatus: "Active",
    });
    return true;
  });
  // Returned, not thrown: production builds replace a thrown action error's message.
  if (!created) {
    return { success: false, message: "A clinical case already exists for this student." };
  }

  refresh();
  return { success: true, message: "Clinical case created." };
}

export async function markTriageReviewed(triageEventId: string, note: string) {
  const supervisor = await currentSupervisor();
  if (!supervisor?.profile?.id || !supervisor.session.user.id) throw new Error("Unauthorised");

  // Only the supervisor the event is referred to reviews it, and the fellow can route it to
  // another supervisor while this one is writing the review.
  const [reviewed] = await db
    .update(triageEvent)
    .set({
      reviewedById: supervisor.session.user.id,
      reviewedAt: new Date(),
      reviewNote: note,
    })
    .where(
      and(
        eq(triageEvent.id, triageEventId),
        eq(triageEvent.referredSupervisorId, supervisor.profile.id),
      ),
    )
    .returning({ id: triageEvent.id });
  refresh();
  if (!reviewed) {
    return {
      success: false,
      message: "This referral is no longer yours to review: the fellow has routed it elsewhere.",
    };
  }
  return { success: true, message: "Marked as reviewed — no case needed." };
}
