// @vitest-environment node
import { and, eq, isNotNull, ne } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import {
  fetchSchoolReferrals,
  fetchTeacherReferral,
} from "#/app/(platform)/teacher/referrals/queries";
import { db } from "#/db/client";
import {
  clinicalLead,
  clinicalScreeningInfo,
  clinicalTeam,
  student,
  teacherReferral,
  teacherReferralBrief,
  teacherReferralClinicalNote,
  teacherReferralEvent,
} from "#/db/schema";
import { objectId } from "#/lib/crypto";

const CLINICAL_NOTE = "Clinical note: PHQ-9 of 19, passive ideation";
const COORDINATION_NOTE = "Coordination note: the nurse is on leave until Monday";

let schoolId: string;
let otherSchoolId: string;
let referralId: string;
const studentId = objectId("stu");
let caseId: string;

beforeAll(async () => {
  const [school] = await db
    .select({ schoolId: student.schoolId })
    .from(student)
    .where(isNotNull(student.schoolId))
    .limit(1);
  if (!school?.schoolId) throw new Error("The seed has no student with a school");
  schoolId = school.schoolId;
  const [other] = await db
    .select({ schoolId: student.schoolId })
    .from(student)
    .where(and(isNotNull(student.schoolId), ne(student.schoolId, schoolId)))
    .limit(1);
  const [lead] = await db.select({ id: clinicalLead.id }).from(clinicalLead).limit(1);
  const [member] = await db.select({ id: clinicalTeam.id }).from(clinicalTeam).limit(1);
  if (!other?.schoolId || !lead || !member) throw new Error("The seed is missing rows");
  otherSchoolId = other.schoolId;

  // A student and case of its own, so no other test's open referral gets in the way.
  await db.insert(student).values({ id: studentId, visibleId: studentId, schoolId });
  const [kase] = await db
    .insert(clinicalScreeningInfo)
    .values({ studentId, caseStatus: "Active", riskStatus: "Low" })
    .returning({ id: clinicalScreeningInfo.id });
  if (!kase) throw new Error("The insert returned no case");
  caseId = kase.id;

  const [row] = await db
    .insert(teacherReferral)
    .values({
      origin: "CLINICAL_LEAD",
      schoolId,
      studentId,
      caseId,
      clinicalLeadId: lead.id,
      urgency: "URGENT",
      service: "COUNSELLING",
      status: "ACCEPTED",
      submittedAt: new Date("2026-03-02T08:00:00.000Z"),
    })
    .returning({ id: teacherReferral.id });
  if (!row) throw new Error("The insert returned no referral");
  referralId = row.id;
  await db.insert(teacherReferralBrief).values({
    referralId,
    parentScript: "Tell the parent the school is getting her some support.",
  });
  await db.insert(teacherReferralClinicalNote).values({ referralId, note: CLINICAL_NOTE });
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
      payload: { text: COORDINATION_NOTE },
    },
  ]);
});

afterAll(async () => {
  await db.delete(teacherReferral).where(eq(teacherReferral.id, referralId));
  await db.delete(clinicalScreeningInfo).where(eq(clinicalScreeningInfo.id, caseId));
  await db.delete(student).where(eq(student.id, studentId));
});

describe("what a teacher's pages read", () => {
  it("gives the referral page the brief and the shared timeline, never a clinical note", async () => {
    const detail = await fetchTeacherReferral(schoolId, referralId);
    expect(detail?.brief?.parentScript).toBe(
      "Tell the parent the school is getting her some support.",
    );
    expect(detail?.timeline.map((e) => [e.type, e.audience])).toEqual([["ACCEPTED", "ALL"]]);
    const sent = JSON.stringify(detail);
    expect(sent).not.toContain(CLINICAL_NOTE);
    expect(sent).not.toContain(COORDINATION_NOTE);
  });

  it("gives the lists no clinical note either", async () => {
    const rows = await fetchSchoolReferrals(schoolId);
    expect(rows.map((r) => r.id)).toContain(referralId);
    const sent = JSON.stringify(rows);
    expect(sent).not.toContain(CLINICAL_NOTE);
    expect(sent).not.toContain(COORDINATION_NOTE);
  });

  it("finds nothing for another school's teacher", async () => {
    expect(await fetchTeacherReferral(otherSchoolId, referralId)).toBeNull();
    expect((await fetchSchoolReferrals(otherSchoolId)).map((r) => r.id)).not.toContain(referralId);
  });
});
