import { sql } from "drizzle-orm";

import { teacherReferral, teacherReferralEvent } from "#/db/schema";

const e = teacherReferralEvent;
const everHeld = (status: "CONSENT_PENDING" | "SELF_NAVIGATING") => sql`EXISTS (
  SELECT 1 FROM ${e} WHERE ${e.referralId} = ${teacherReferral.id} AND ${e.toStatus} = ${status})`;

/**
 * The referrals the clinical team sees: every one sent to it, and those waiting on consent or going
 * on their own, closed ones included. A brief the teacher has not acted on stays with the clinical
 * lead.
 */
export const seenByClinicalTeam = sql`(${teacherReferral.submittedAt} IS NOT NULL
  OR ${everHeld("CONSENT_PENDING")} OR ${everHeld("SELF_NAVIGATING")})`;

/** Where the referral sits for the clinical team; see QueueTrack. */
export const queueTrack = sql<"SENT" | "CONSENT" | "SELF">`CASE
  WHEN ${teacherReferral.submittedAt} IS NOT NULL THEN 'SENT'
  WHEN ${everHeld("SELF_NAVIGATING")} THEN 'SELF'
  ELSE 'CONSENT' END`;
