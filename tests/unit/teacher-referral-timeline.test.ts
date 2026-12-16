// @vitest-environment node
import { eq, isNotNull } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { db } from "#/db/client";
import { clinicalTeam, student, teacherReferral, teacherReferralEvent } from "#/db/schema";
import { describeEvent, referralTimeline } from "#/lib/teacher-referrals/timeline";

let referralId: string;
let clinicalTeamName: string;

beforeAll(async () => {
  const [pupil] = await db
    .select({ id: student.id, schoolId: student.schoolId })
    .from(student)
    .where(isNotNull(student.schoolId))
    .limit(1);
  const [member] = await db
    .select({ id: clinicalTeam.id, name: clinicalTeam.name })
    .from(clinicalTeam)
    .limit(1);
  if (!pupil?.schoolId || !member) throw new Error("The seed is missing rows");
  clinicalTeamName = member.name;
  const [row] = await db
    .insert(teacherReferral)
    .values({
      origin: "TEACHER",
      schoolId: pupil.schoolId,
      studentId: pupil.id,
      urgency: "URGENT",
      service: "COUNSELLING",
      status: "ACCEPTED",
      submittedAt: new Date("2026-03-02T08:00:00.000Z"),
    })
    .returning({ id: teacherReferral.id });
  if (!row) throw new Error("The insert returned no referral");
  referralId = row.id;
  await db.insert(teacherReferralEvent).values([
    {
      referralId,
      occurredAt: new Date("2026-03-02T09:00:00.000Z"),
      actorRole: "CLINICAL_TEAM",
      actorId: member.id,
      type: "ACCEPTED",
      audience: "ALL",
      fromStatus: "SUBMITTED",
      toStatus: "ACCEPTED",
    },
    {
      referralId,
      occurredAt: new Date("2026-03-02T10:00:00.000Z"),
      actorRole: "CLINICAL_TEAM",
      actorId: member.id,
      type: "NOTE_ADDED",
      audience: "CLINICAL",
      payload: { text: "Called the facility; the nurse is on leave until Monday." },
    },
  ]);
});

afterAll(async () => {
  await db.delete(teacherReferral).where(eq(teacherReferral.id, referralId));
});

const format = (iso: string) => iso;

describe("a referral's timeline", () => {
  it("shows the clinical team their notes, newest first, with who wrote them", async () => {
    const events = await referralTimeline(referralId, "CLINICAL");
    expect(events.map((e) => [describeEvent(e, format), e.actorName])).toEqual([
      ["Called the facility; the nurse is on leave until Monday.", clinicalTeamName],
      ["Accepted by the clinical team", clinicalTeamName],
    ]);
  });

  it("never shows a teacher the clinical team's notes", async () => {
    const events = await referralTimeline(referralId, "TEACHER");
    expect(events.map((e) => [e.type, e.audience])).toEqual([["ACCEPTED", "ALL"]]);
  });
});
