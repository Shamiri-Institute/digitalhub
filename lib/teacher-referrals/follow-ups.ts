import { desc, eq } from "drizzle-orm";

import { db } from "#/db/client";
import { teacher, teacherReferralFollowUp } from "#/db/schema";

/** The follow-ups the school logged on a referral, newest first. They hold no clinical detail. */
export function referralFollowUps(referralId: string) {
  const f = teacherReferralFollowUp;
  return db
    .select({
      id: f.id,
      type: f.type,
      followUpDate: f.followUpDate,
      stillInCare: f.stillInCare,
      seenAtFacility: f.seenAtFacility,
      schoolAttendance: f.schoolAttendance,
      studentRating: f.studentRating,
      note: f.note,
      concernRaised: f.concernRaised,
      loggedBy: teacher.teacherName,
    })
    .from(f)
    .leftJoin(teacher, eq(teacher.id, f.loggedByTeacherId))
    .where(eq(f.referralId, referralId))
    .orderBy(desc(f.followUpDate), desc(f.createdAt));
}

export type ReferralFollowUp = Awaited<ReturnType<typeof referralFollowUps>>[number];
