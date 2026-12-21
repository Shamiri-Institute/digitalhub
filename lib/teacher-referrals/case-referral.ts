import "server-only";

import { eq, inArray, type SQL, sql } from "drizzle-orm";
import type { AnyPgColumn } from "drizzle-orm/pg-core";

import { db } from "#/db/client";
import type { TeacherReferralStatus } from "#/db/enums";
import { clinicalScreeningInfo, school, student, teacher, teacherReferral } from "#/db/schema";
import { briefBlocker } from "./brief";

/**
 * The status of the referral linked to the case: the open one (there is at most one), else the
 * latest closed. Null when the case has none.
 */
export const caseReferralStatus = (caseId: SQL | typeof clinicalScreeningInfo.id) =>
  sql<TeacherReferralStatus | null>`(
    SELECT ${teacherReferral.status} FROM ${teacherReferral}
    WHERE ${teacherReferral.caseId} = ${caseId}
    ORDER BY ${teacherReferral.status} = 'CLOSED', ${teacherReferral.createdAt} DESC
    LIMIT 1)`;

/** The student is on their school's register: not archived and not dropped out. */
export const onRegister = sql<boolean>`(${student.archivedAt} IS NULL AND ${student.droppedOut} IS NOT TRUE)`;

/** The school is still on the programme: not archived and not dropped out. */
export const schoolActive = sql<boolean>`(${school.archivedAt} IS NULL AND ${school.droppedOut} IS NOT TRUE)`;

/** The school has a teacher who is not archived. */
export const schoolHasTeacher = (schoolId: AnyPgColumn) => sql<boolean>`EXISTS (
  SELECT 1 FROM ${teacher} WHERE ${teacher.schoolId} = ${schoolId} AND ${teacher.archivedAt} IS NULL)`;

/** For each of a clinical lead's cases, its referral tag and why it cannot be escalated, if so. */
export async function caseEscalations(caseIds: string[]) {
  if (caseIds.length === 0) return new Map<string, CaseEscalation>();
  const r = teacherReferral;
  const rows = await db
    .select({
      id: clinicalScreeningInfo.id,
      referralStatus: caseReferralStatus(clinicalScreeningInfo.id),
      // The case's brief the teacher has not confirmed yet, which the case's lead can withdraw.
      pendingBrief: sql<string | null>`(
        SELECT ${r.id} FROM ${r}
        WHERE ${r.caseId} = ${clinicalScreeningInfo.id} AND ${r.status} = 'BRIEF_SENT'
        LIMIT 1)`,
      openReferral: sql<string | null>`(
        SELECT ${r.reference} FROM ${r}
        WHERE ${r.studentId} = ${clinicalScreeningInfo.studentId} AND ${r.status} <> 'CLOSED'
        LIMIT 1)`,
      caseTerminated: sql<boolean>`${clinicalScreeningInfo.caseStatus} = 'Terminated'`,
      onRegister,
      schoolActive,
      schoolHasTeacher: schoolHasTeacher(student.schoolId),
    })
    .from(clinicalScreeningInfo)
    .innerJoin(student, eq(student.id, clinicalScreeningInfo.studentId))
    // Left, so a case whose student has no school still gets a blocker (it has no teacher).
    .leftJoin(school, eq(school.id, student.schoolId))
    .where(inArray(clinicalScreeningInfo.id, caseIds));
  return new Map(
    rows.map((row) => [
      row.id,
      {
        referralStatus: row.referralStatus,
        pendingBrief: row.pendingBrief,
        briefBlocker: briefBlocker(row),
      },
    ]),
  );
}

export type CaseEscalation = {
  referralStatus: TeacherReferralStatus | null;
  pendingBrief: string | null;
  briefBlocker: string | null;
};
