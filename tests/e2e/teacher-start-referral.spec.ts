import { subDays } from "date-fns";
import { formatInTimeZone } from "date-fns-tz";
import { eq, inArray, sql } from "drizzle-orm";

import { db } from "#/db/client";
import { ImplementerRole } from "#/db/enums";
import {
  clinicalScreeningInfo,
  implementerMember,
  referralFacility,
  school,
  student,
  teacher,
  teacherReferral,
  teacherReferralEvent,
  user,
} from "#/db/schema";
import { addImplementerMember } from "#/lib/actions/admin/members";
import { objectId } from "#/lib/crypto";
import { SCHOOL_TIME_ZONE } from "#/lib/schedule-view";
import { expect, test, type Undo } from "#/tests/fixtures";
import { required, signInWithEmail, uniqueSuffix } from "#/tests/helpers";
import { getUrl } from "#/tests/pages/helpers";
import type { Page } from "@playwright/test";

/**
 * A teacher who has accepted the confidentiality statement, at a school of their own with two
 * students, in a hub with an emergency facility that runs an adolescent clinic and a facility that
 * only counsels. Another school in the hub has a third student.
 * Everything is removed in `undo`.
 */
async function teacherWithSchool(undo: Undo) {
  const {
    rows: [hubRow],
  } = await db.execute<{ hubId: string; implementerId: string }>(sql`
    select h.id as "hubId", h.implementer_id as "implementerId"
    from hubs h
    join projects p on p.id = h.project_id and p.is_default
    order by h.id
    limit 1`);
  required(hubRow, "a hub of the default project");
  const suffix = uniqueSuffix();
  const schoolId = objectId("sch");
  const otherSchoolId = objectId("sch");
  const students = {
    amina: { id: objectId("stu"), name: `Amina Wanjiru ${suffix}` },
    brian: { id: objectId("stu"), name: `Brian Otieno ${suffix}` },
    other: { id: objectId("stu"), name: `Carol Other School ${suffix}` },
  };
  const facility = {
    id: objectId("fac"),
    name: `E2E Casualty ${suffix}`,
    contact: `Nurse E2E ${suffix}`,
  };
  const counselling = { id: objectId("fac"), name: `E2E Counselling Only ${suffix}` };
  const teacherId = objectId("tch");
  const email = `teacher-${suffix}@test.com`;

  await db.transaction(async (tx) => {
    await tx.insert(school).values([
      {
        id: schoolId,
        visibleId: schoolId,
        schoolName: `E2E Referral School ${suffix}`,
        hubId: hubRow.hubId,
        boardingDay: "Both",
      },
      {
        id: otherSchoolId,
        visibleId: otherSchoolId,
        schoolName: `E2E Other School ${suffix}`,
        hubId: hubRow.hubId,
      },
    ]);
    await tx.insert(student).values([
      {
        id: students.amina.id,
        visibleId: students.amina.id,
        studentName: students.amina.name,
        schoolId,
        admissionNumber: "A101",
        form: 2,
        stream: "East",
      },
      {
        id: students.brian.id,
        visibleId: students.brian.id,
        studentName: students.brian.name,
        schoolId,
        admissionNumber: "B202",
        form: 3,
      },
      {
        id: students.other.id,
        visibleId: students.other.id,
        studentName: students.other.name,
        schoolId: otherSchoolId,
      },
    ]);
    await tx.insert(referralFacility).values([
      {
        id: facility.id,
        hubId: hubRow.hubId,
        name: facility.name,
        ownership: "PUBLIC",
        services: ["ADOLESCENT_CLINIC"],
        mentalHealthContactName: facility.contact,
        mentalHealthContactPhone: "0712000777",
        handlesEmergencies: true,
        emergencyPhone: "0712000999",
      },
      {
        id: counselling.id,
        hubId: hubRow.hubId,
        name: counselling.name,
        ownership: "PRIVATE",
        services: ["COUNSELLING"],
        mentalHealthContactName: "Counsellor E2E",
        mentalHealthContactPhone: "0712000888",
      },
    ]);
    await tx.insert(teacher).values({
      id: teacherId,
      implementerId: hubRow.implementerId,
      schoolId,
      teacherName: "Referring Teacher",
      teacherEmail: email,
      confidentialityAcceptedAt: new Date(),
    });
    await addImplementerMember(tx, {
      implementerId: hubRow.implementerId,
      email,
      name: "Referring Teacher",
      role: ImplementerRole.TEACHER,
      identifier: teacherId,
    });
  });
  const studentIds = Object.values(students).map((s) => s.id);
  undo(async () => {
    await db.transaction(async (tx) => {
      await tx.delete(teacherReferral).where(inArray(teacherReferral.studentId, studentIds));
      await tx
        .delete(clinicalScreeningInfo)
        .where(inArray(clinicalScreeningInfo.studentId, studentIds));
      await tx.delete(student).where(inArray(student.id, studentIds));
      await tx
        .delete(referralFacility)
        .where(inArray(referralFacility.id, [facility.id, counselling.id]));
      await tx.delete(implementerMember).where(eq(implementerMember.identifier, teacherId));
      await tx.delete(teacher).where(eq(teacher.id, teacherId));
      await tx.delete(user).where(eq(user.email, email));
      await tx.delete(school).where(inArray(school.id, [schoolId, otherSchoolId]));
    });
  });
  return { email, teacherId, schoolId, students, facility, counselling };
}

async function pickStudent(page: Page, name: string) {
  await page.getByRole("button", { name: "Student", exact: true }).click();
  await page.getByPlaceholder("Name or admission number").fill(name);
  await page.getByRole("option", { name: new RegExp(name) }).click();
}

async function referralOf(studentId: string) {
  const rows = await db
    .select()
    .from(teacherReferral)
    .where(eq(teacherReferral.studentId, studentId));
  expect(rows).toHaveLength(1);
  const [row] = rows;
  required(row, "the referral");
  return row;
}

test("a teacher refers a student from their own school to the clinical team", async ({
  page,
  context,
  undo,
}) => {
  const setup = await teacherWithSchool(undo);
  await signInWithEmail(context, setup.email);
  await page.goto(getUrl("/teacher/referrals"));
  await page.getByRole("link", { name: "Start a referral" }).click();
  await expect(page.getByRole("heading", { name: "Start a referral" })).toBeVisible();

  await page.getByRole("button", { name: "Student", exact: true }).click();
  await page.getByPlaceholder("Name or admission number").fill(setup.students.other.name);
  await expect(page.getByRole("option")).toHaveCount(0);
  await page.getByPlaceholder("Name or admission number").fill(setup.students.amina.name);
  await page
    .getByRole("option", { name: `${setup.students.amina.name} · Adm A101 · Form 2 East` })
    .click();

  await page.getByRole("combobox").filter({ hasText: "Choose" }).click();
  await page.getByRole("option", { name: "Boarder" }).click();
  await page.getByLabel("Parent or guardian contact").fill("0712345678 (mother)");
  await page.getByLabel("Withdrawing from friends").check();
  await page.getByLabel("Falling marks").check();
  await page.getByLabel(/In your own words/).fill("Sits alone since mid-term.");
  await page.getByLabel(/Priority: Seen within 7 days/).check();
  await page.getByLabel(/The principal has approved/).check();
  await page.getByLabel(/they agree/).check();
  await page.getByLabel("By phone, with a witness").check();
  await page.getByLabel("Witness to the phone consent").fill("Deputy principal");
  await page.getByLabel("Unknown").check();
  await page.getByLabel("Who will go with the student?").fill("Mother");
  await page.getByRole("button", { name: "Send to the clinical team" }).click();

  await expect(page.getByText("Referral sent to the clinical team").first()).toBeVisible();
  await expect(page).toHaveURL(getUrl("/teacher/referrals"));

  const referral = await referralOf(setup.students.amina.id);
  expect(referral).toMatchObject({
    origin: "TEACHER",
    schoolId: setup.schoolId,
    status: "SUBMITTED",
    urgency: "PRIORITY",
    service: "COUNSELLING",
    boarding: true,
    guardianContact: "0712345678 (mother)",
    signs: ["WITHDRAWING", "FALLING_MARKS"],
    concernNote: "Sits alone since mid-term.",
    parentConsent: "PHONE_WITNESSED",
    consentWitness: "Deputy principal",
    shaStatus: "UNKNOWN",
    escort: "Mother",
    caseId: null,
  });
  expect(referral.reference).toMatch(/^SHR-\d{5}$/);
  required(referral.submittedAt, "submitted_at");
  expect(referral.dueAt?.getTime()).toBe(referral.submittedAt.getTime() + 168 * 3600 * 1000);
  const events = await db
    .select({
      type: teacherReferralEvent.type,
      actorId: teacherReferralEvent.actorId,
      toStatus: teacherReferralEvent.toStatus,
    })
    .from(teacherReferralEvent)
    .where(eq(teacherReferralEvent.referralId, referral.id));
  expect(events).toEqual([{ type: "CREATED", actorId: setup.teacherId, toStatus: "SUBMITTED" }]);

  await page.goto(getUrl("/teacher/referrals/new"));
  await pickStudent(page, setup.students.amina.name);
  await expect(
    page.getByText(
      `This student already has an open referral, ${referral.reference}, so a new one cannot be recorded.`,
      { exact: false },
    ),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Send to the clinical team" })).toBeDisabled();
});

test("a danger sign makes the referral an emergency, sent without consent", async ({
  page,
  context,
  undo,
}) => {
  const setup = await teacherWithSchool(undo);
  await signInWithEmail(context, setup.email);
  await page.goto(getUrl("/teacher/referrals/new"));

  await pickStudent(page, setup.students.brian.name);
  await page.getByLabel("Hopelessness").check();
  await page.getByLabel(/Routine: Seen within 30 days/).check();
  await page.getByLabel(/prefers to go to a facility on their own/).check();
  await page.getByLabel(/I have agreed this with the student/).check();
  await page.getByLabel("Talking about wanting to die").check();
  await expect(page.getByLabel(/Emergency: Seen within the hour/)).toBeChecked();
  await page.getByLabel("Follow-up date").fill("2099-01-15");
  await page.getByLabel("Hopelessness").uncheck();
  await expect(page.getByLabel("Follow-up date")).toHaveValue("2099-01-15");
  const steps = page.getByRole("alert").filter({ hasText: "Emergency: act first, record after" });
  await expect(steps).toContainText(`${setup.facility.name}: +254 712 000999`);
  await page.getByLabel("Not yet, refused or unreachable").check();
  await expect(page.getByText("In an emergency, consent is not needed to act.")).toBeVisible();
  await page.getByLabel("Unknown").check();
  await expect(page.getByLabel(/prefers to go to a facility on their own/)).toHaveCount(0);
  await page.getByRole("button", { name: "Record emergency referral" }).click();

  await expect(page.getByText("Emergency referral recorded.").first()).toBeVisible();
  const recorded = page
    .getByRole("alert")
    .filter({ hasText: "Emergency referral recorded: keep acting" });
  await expect(recorded).toContainText(`${setup.facility.name}: +254 712 000999`);
  await expect(page).toHaveURL(getUrl("/teacher/referrals/new"));
  await expect(page.getByRole("link", { name: "Go to My referrals" })).toBeVisible();
  const referral = await referralOf(setup.students.brian.id);
  expect(referral).toMatchObject({
    status: "SUBMITTED",
    urgency: "EMERGENCY",
    signs: ["WANTS_TO_DIE"],
    principalApproved: false,
    studentAssent: false,
    parentConsent: "NOT_YET",
  });
});

test("child protection keeps no hidden answers and is never left to the student", async ({
  page,
  context,
  undo,
}) => {
  const setup = await teacherWithSchool(undo);
  await signInWithEmail(context, setup.email);
  await page.goto(getUrl("/teacher/referrals/new"));

  await pickStudent(page, setup.students.brian.name);
  const childProtection = page.getByLabel(/suspected or disclosed abuse/);
  const routine = page.getByLabel(/Routine: Seen within 30 days/);
  const ownWay = page.getByLabel(/prefers to go to a facility on their own/);
  await childProtection.check();
  await page.getByLabel("Sexual assault in the last 72 hours.").check();
  await expect(page.getByLabel(/Emergency: Seen within the hour/)).toBeChecked();
  await childProtection.uncheck();
  await routine.check();
  await page.getByLabel("Falling marks").check();
  await expect(routine).toBeChecked();
  await expect(ownWay).toBeVisible();

  await page.getByLabel("Abuse happening now or afraid to go home").check();
  await expect(childProtection).toBeChecked();
  await expect(page.getByLabel(/Emergency: Seen within the hour/)).toBeChecked();
  await expect(ownWay).toHaveCount(0);
  await expect(page.getByLabel("Sexual assault in the last 72 hours.")).not.toBeChecked();
  await page.getByLabel("Not yet, refused or unreachable").check();
  await page.getByLabel("Unknown").check();
  await page.getByRole("button", { name: "Record emergency referral" }).click();

  await expect(page.getByText("Emergency referral recorded.").first()).toBeVisible();
  const referral = await referralOf(setup.students.brian.id);
  expect(referral).toMatchObject({
    status: "SUBMITTED",
    urgency: "EMERGENCY",
    signs: ["FALLING_MARKS", "UNSAFE_AT_HOME"],
    abuseConcern: true,
    sexualAssault72h: false,
    reportedToPrincipal: false,
  });
  // Its URL never gives the student a go-on-your-own slip.
  const slip = await page.goto(getUrl(`/teacher/referrals/${referral.id}/slip`));
  expect(slip?.status()).toBe(404);
});

test("a paper child protection referral without consent goes to the clinical team, due from today", async ({
  page,
  context,
  undo,
}) => {
  const setup = await teacherWithSchool(undo);
  await signInWithEmail(context, setup.email);
  await page.goto(getUrl("/teacher/referrals/new"));

  await pickStudent(page, setup.students.brian.name);
  await page.getByLabel("Withdrawing from friends").check();
  await page.getByLabel(/Urgent: Seen within 72 hours/).check();
  await page.getByLabel(/suspected or disclosed abuse/).check();
  await page.getByLabel(/has been told today/).check();
  await page.getByLabel("Not yet, refused or unreachable").check();
  await expect(page.getByText("Consent does not stop protection")).toBeVisible();
  await page.getByLabel("Unknown").check();
  await page.getByLabel("I am entering this from a paper form.").check();
  const paperDate = formatInTimeZone(subDays(new Date(), 10), SCHOOL_TIME_ZONE, "yyyy-MM-dd");
  await page.getByLabel("Date on the paper form").fill(paperDate);
  const sentAfter = new Date();
  await page.getByRole("button", { name: "Send to the clinical team" }).click();

  await expect(page.getByText("Referral sent to the clinical team").first()).toBeVisible();
  const referral = await referralOf(setup.students.brian.id);
  expect(referral).toMatchObject({
    status: "SUBMITTED",
    abuseConcern: true,
    reportedToPrincipal: true,
    principalApproved: false,
    enteredFromPaper: true,
  });
  required(referral.submittedAt, "submitted_at");
  expect(referral.submittedAt.getTime()).toBeGreaterThanOrEqual(sentAfter.getTime() - 1000);
  expect(referral.dueAt?.getTime()).toBe(referral.submittedAt.getTime() + 72 * 3600 * 1000);
  const [event] = await db
    .select({ occurredAt: teacherReferralEvent.occurredAt })
    .from(teacherReferralEvent)
    .where(eq(teacherReferralEvent.referralId, referral.id));
  expect(event?.occurredAt).toEqual(new Date(`${paperDate}T05:00:00.000Z`));
});

test("a referral without consent waits as consent pending, and keeps the paper form's date", async ({
  page,
  context,
  undo,
}) => {
  const setup = await teacherWithSchool(undo);
  const [kase] = await db
    .insert(clinicalScreeningInfo)
    .values({ studentId: setup.students.brian.id, caseStatus: "Active", riskStatus: "No" })
    .returning({ id: clinicalScreeningInfo.id });
  await signInWithEmail(context, setup.email);
  await page.goto(getUrl("/teacher/referrals/new"));

  await page.getByRole("button", { name: "Send to the clinical team" }).click();
  await expect(page.getByText("Choose the student.")).toBeVisible();
  await expect(page.getByText("Choose how urgent it is.")).toBeVisible();
  await expect(page.getByText("Record the parent or guardian consent.")).toBeVisible();

  await pickStudent(page, setup.students.brian.name);
  await page.getByLabel(/Urgent: Seen within 72 hours/).check();
  await page.getByLabel(/The principal has approved/).check();
  await page.getByLabel("Not yet, refused or unreachable").check();
  await expect(page.getByLabel(/prefers to go to a facility on their own/)).toHaveCount(0);
  await page.getByLabel("Not registered: steps given to the family").check();
  await page.getByLabel("I am entering this from a paper form.").check();
  const paperDate = formatInTimeZone(subDays(new Date(), 30), SCHOOL_TIME_ZONE, "yyyy-MM-dd");
  await page.getByLabel("Date on the paper form").fill(paperDate);
  await page.getByRole("button", { name: "Save as consent pending" }).click();
  await expect(
    page.getByText("Tick what you noticed or describe it in your own words."),
  ).toBeVisible();
  await page.getByLabel(/In your own words/).fill("Cries in class.");
  await page.getByRole("button", { name: "Save as consent pending" }).click();

  await expect(page.getByText("Saved as consent pending.").first()).toBeVisible();
  const referral = await referralOf(setup.students.brian.id);
  expect(referral).toMatchObject({
    status: "CONSENT_PENDING",
    submittedAt: null,
    dueAt: null,
    enteredFromPaper: true,
    caseId: kase?.id,
  });
  const [event] = await db
    .select({ occurredAt: teacherReferralEvent.occurredAt })
    .from(teacherReferralEvent)
    .where(eq(teacherReferralEvent.referralId, referral.id));
  expect(event?.occurredAt).toEqual(new Date(`${paperDate}T05:00:00.000Z`));
});

test("a student who goes on their own gets a slip with the hub's facilities", async ({
  page,
  context,
  undo,
}) => {
  const setup = await teacherWithSchool(undo);
  await signInWithEmail(context, setup.email);
  await page.goto(getUrl("/teacher/referrals/new"));

  await pickStudent(page, setup.students.amina.name);
  await page.getByLabel("Constant sadness or crying").check();
  await page.getByLabel(/Routine: Seen within 30 days/).check();
  await page.getByRole("combobox").filter({ hasText: "Counselling" }).click();
  await page.getByRole("option", { name: "Adolescent clinic" }).click();
  await page.getByLabel(/The principal has approved/).check();
  await page.getByLabel(/they agree/).check();
  await page.getByLabel("Written (consent form)").check();
  await page.getByLabel("Registered", { exact: true }).check();
  await page.getByLabel(/prefers to go to a facility on their own/).check();
  await page.getByLabel("Reason (no clinical detail)").fill("Family prefers their own doctor");
  await page.getByRole("button", { name: "Record and give details" }).click();
  await expect(page.getByText("Agree it with the student first.")).toBeVisible();
  await page.getByLabel(/they can come back to the school pathway/).check();
  await page.getByRole("button", { name: "Record and give details" }).click();

  await expect(
    page.getByRole("heading", { name: "Referral details for the student" }),
  ).toBeVisible();
  const referral = await referralOf(setup.students.amina.id);
  expect(referral).toMatchObject({
    status: "SELF_NAVIGATING",
    submittedAt: null,
    selfNavReason: "Family prefers their own doctor",
  });
  await expect(page).toHaveURL(getUrl(`/teacher/referrals/${referral.id}/slip`));
  await expect(page.getByText("Service: Adolescent clinic")).toBeVisible();
  await expect(page.getByText(`Reference: ${referral.reference}`)).toBeVisible();
  await expect(page.getByText(`${setup.facility.contact}: +254 712 000777`)).toBeVisible();
  await expect(page.getByText(setup.counselling.name)).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Print" })).toBeVisible();
});
