import { sql } from "drizzle-orm";

import { teacherReferral, teacherReferralEvent } from "#/db/schema";

const e = teacherReferralEvent;

/** When the clinical team last did anything on the referral. */
export const lastClinicalTeamAt = sql<Date | null>`(
  SELECT max(${e.occurredAt}) FROM ${e}
  WHERE ${e.referralId} = ${teacherReferral.id} AND ${e.actorRole} = 'CLINICAL_TEAM')`.mapWith(
  teacherReferral.dueAt,
);

/**
 * When the clinical team last took a step the school can see. A note only the clinical team reads
 * does not answer an emergency the teacher reported: nobody has told the school anything.
 */
export const lastClinicalTeamStepAt = sql<Date | null>`(
  SELECT max(${e.occurredAt}) FROM ${e}
  WHERE ${e.referralId} = ${teacherReferral.id} AND ${e.actorRole} = 'CLINICAL_TEAM'
    AND ${e.audience} = 'ALL')`.mapWith(teacherReferral.dueAt);

/**
 * The school reported an emergency after care was completed, which sent the referral back to the
 * clinical team. Takes the referral's id, or its column in a query that joins other tables: a
 * query on one table names its columns without the table, which the subquery would read as its own.
 */
export const reopenedAfterCare = (
  referralId: string | typeof teacherReferral.id,
) => sql<boolean>`EXISTS (
  SELECT 1 FROM ${e}
  WHERE ${e.referralId} = ${referralId} AND ${e.type} = 'CONCERN_RAISED'
    AND ${e.fromStatus} = 'CARE_COMPLETED')`;

/** When the teacher last reported an emergency on the referral. */
export const lastEmergencyReportAt = sql<Date | null>`(
  SELECT max(${e.occurredAt}) FROM ${e}
  WHERE ${e.referralId} = ${teacherReferral.id} AND ${e.actorRole} = 'TEACHER'
    AND ${e.payload} ->> 'escalatedFrom' IS NOT NULL)`.mapWith(teacherReferral.dueAt);
