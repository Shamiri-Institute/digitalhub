import { sql } from "drizzle-orm";

import { teacherReferral, teacherReferralEvent } from "#/db/schema";

const e = teacherReferralEvent;

/** When the clinical team last did anything on the referral. */
export const lastClinicalTeamAt = sql<Date | null>`(
  SELECT max(${e.occurredAt}) FROM ${e}
  WHERE ${e.referralId} = ${teacherReferral.id} AND ${e.actorRole} = 'CLINICAL_TEAM')`.mapWith(
  teacherReferral.dueAt,
);

/** When the teacher last reported an emergency on the referral. */
export const lastEmergencyReportAt = sql<Date | null>`(
  SELECT max(${e.occurredAt}) FROM ${e}
  WHERE ${e.referralId} = ${teacherReferral.id} AND ${e.actorRole} = 'TEACHER'
    AND ${e.payload} ->> 'escalatedFrom' IS NOT NULL)`.mapWith(teacherReferral.dueAt);
