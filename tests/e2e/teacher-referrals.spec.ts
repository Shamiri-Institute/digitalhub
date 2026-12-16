import { addDays } from "date-fns";
import { formatInTimeZone } from "date-fns-tz";

import { db } from "#/db/client";
import {
  clinicalTeam,
  teacherReferral,
  teacherReferralClinicalNote,
  teacherReferralEvent,
  teacherReferralFollowUp,
} from "#/db/schema";
import { SCHOOL_TIME_ZONE } from "#/lib/schedule-view";
import type { Page } from "@playwright/test";

import { expect, test } from "#/tests/fixtures";
import { required, signInWithEmail } from "#/tests/helpers";
import { getUrl } from "#/tests/pages/helpers";
import { teacherWithSchool } from "#/tests/teacher-referral-setup";

/** React reports invalid nesting and hydration mismatches as console errors. */
function renderErrors(page: Page) {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error" && /hydrat|descendant of/i.test(message.text())) {
      errors.push(message.text());
    }
  });
  return errors;
}

type Setup = Awaited<ReturnType<typeof teacherWithSchool>>;
type Values = Partial<typeof teacherReferral.$inferInsert>;

const hoursAgo = (hours: number) => new Date(Date.now() - hours * 3600_000);
const kenyaDay = (date: Date) => formatInTimeZone(date, SCHOOL_TIME_ZONE, "yyyy-MM-dd");

async function clinicalTeamMember() {
  const [member] = await db.select({ id: clinicalTeam.id }).from(clinicalTeam).limit(1);
  required(member, "a clinical team member");
  return member.id;
}

/** A referral the clinical team is working on, with its history. */
async function referral(setup: Setup, studentId: string, values: Values) {
  const [row] = await db
    .insert(teacherReferral)
    .values({
      origin: "TEACHER",
      schoolId: setup.schoolId,
      studentId,
      urgency: "URGENT",
      service: "COUNSELLING",
      status: "SUBMITTED",
      signs: ["WITHDRAWING"],
      concernNote: "Sits alone at lunch since mid-term.",
      parentConsent: "WRITTEN",
      studentAssent: true,
      shaStatus: "REGISTERED",
      escort: "Mother",
      submittedAt: hoursAgo(30),
      ...values,
    })
    .returning({ id: teacherReferral.id, reference: teacherReferral.reference });
  required(row, "the referral");
  await db.insert(teacherReferralEvent).values({
    referralId: row.id,
    occurredAt: hoursAgo(30),
    actorRole: "TEACHER",
    actorId: setup.teacherId,
    type: "CREATED",
    audience: "ALL",
    toStatus: "SUBMITTED",
  });
  return row;
}

test("the teacher's home and lists show what needs their action", async ({
  page,
  context,
  undo,
}) => {
  const setup = await teacherWithSchool(undo);
  const { amina, brian, other } = setup.students;
  await referral(setup, amina.id, {
    status: "INFO_NEEDED",
    infoRequest: "Please confirm the escort's phone number.",
    infoRequestedAt: hoursAgo(2),
  });
  await referral(setup, amina.id, {
    status: "CLOSED",
    closedAt: hoursAgo(400),
    closureOutcome: "CARE_COMPLETED",
    submittedAt: hoursAgo(500),
    firstSeenAt: hoursAgo(450),
  });
  await referral(setup, brian.id, {
    urgency: "PRIORITY",
    status: "APPOINTMENT_SET",
    facilityId: setup.facility.id,
    appointmentAt: addDays(new Date(), 3),
    followUpDate: new Date(`${kenyaDay(addDays(new Date(), 1))}T00:00:00.000Z`),
  });
  // Another school's teacher's referral, in the same hub.
  await db.insert(teacherReferral).values({
    origin: "TEACHER",
    schoolId: setup.otherSchoolId,
    studentId: other.id,
    urgency: "EMERGENCY",
    service: "COUNSELLING",
    status: "CONSENT_PENDING",
  });

  const consoleErrors = renderErrors(page);
  await signInWithEmail(context, setup.email);
  await page.goto(getUrl("/teacher"));
  const stats = page.locator("dl").first();
  await expect(stats).toContainText("Need your action2");
  await expect(stats).toContainText("Open referrals2");
  await expect(stats).toContainText("Closed1");
  const action = page.getByRole("region", { name: "Needs your action" });
  const rows = action.getByRole("link");
  await expect(rows).toHaveCount(2);
  await expect(rows.nth(0)).toContainText(amina.name);
  await expect(rows.nth(0)).toContainText("Reply to the clinical team");
  await expect(rows.nth(0)).toContainText("Information needed");
  await expect(rows.nth(1)).toContainText(brian.name);
  await expect(rows.nth(1)).toContainText("Follow-up due");
  await expect(rows.nth(1)).toContainText(setup.facility.name);
  await expect(page.getByText(other.name)).toHaveCount(0);
  const numbers = page.getByRole("region", { name: "Emergency numbers" });
  await expect(numbers).toContainText(`${setup.facility.name}+254 712 000999`);
  const facilities = page.getByRole("region", { name: /^Facilities in/ });
  await expect(facilities).toContainText(`${setup.facility.contact}: +254 712 000777`);
  await expect(facilities).toContainText("Counsellor E2E: +254 712 000888");

  await page
    .getByRole("navigation", { name: "Main" })
    .getByRole("link", { name: "My referrals" })
    .click();
  const tabs = page.getByRole("navigation", { name: "Referral lists" });
  await expect(tabs.getByRole("link", { name: /Action needed/ })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await expect(page.getByRole("main").getByRole("listitem")).toHaveCount(2);
  await tabs.getByRole("link", { name: /In progress/ }).click();
  await expect(page).toHaveURL(/tab=progress/);
  await expect(page.getByRole("main").getByRole("listitem")).toHaveText([new RegExp(brian.name)]);
  await tabs.getByRole("link", { name: /Closed/ }).click();
  await expect(page.getByRole("main").getByRole("listitem")).toHaveText([
    new RegExp(`${amina.name}.*Closed`),
  ]);
  await tabs.getByRole("link", { name: /All/ }).click();
  await expect(page.getByRole("main").getByRole("listitem")).toHaveCount(3);
  expect(consoleErrors).toEqual([]);
});

test("the referral page shows progress and feedback, never the clinical notes", async ({
  page,
  context,
  undo,
}) => {
  const setup = await teacherWithSchool(undo);
  const member = await clinicalTeamMember();
  const row = await referral(setup, setup.students.brian.id, {
    status: "CARE_COMPLETED",
    facilityId: setup.facility.id,
    facilityContactPerson: setup.facility.contact,
    appointmentAt: hoursAgo(100),
    appointmentWith: "Dr Otieno",
    appointmentBring: "SHA number and the referral slip",
    firstSeenAt: hoursAgo(99),
    feedbackNextStep: "Four sessions completed. No further visits needed.",
    feedbackSchoolSupport: "Check in every two weeks",
  });
  await db.insert(teacherReferralClinicalNote).values({
    referralId: row.id,
    note: "Clinical note: PHQ-9 of 19",
  });
  await db.insert(teacherReferralEvent).values([
    {
      referralId: row.id,
      occurredAt: hoursAgo(28),
      actorRole: "CLINICAL_TEAM",
      actorId: member,
      type: "ACCEPTED",
      audience: "ALL",
      fromStatus: "SUBMITTED",
      toStatus: "ACCEPTED",
    },
    {
      referralId: row.id,
      occurredAt: hoursAgo(27),
      actorRole: "CLINICAL_TEAM",
      actorId: member,
      type: "NOTE_ADDED",
      audience: "CLINICAL",
      payload: { text: "Coordination note: the nurse is on leave" },
    },
  ]);

  const consoleErrors = renderErrors(page);
  await signInWithEmail(context, setup.email);
  await page.goto(getUrl(`/teacher/referrals/${row.id}`));
  await expect(page.getByRole("heading", { name: setup.students.brian.name })).toBeVisible();
  await expect(page.getByText(row.reference)).toBeVisible();
  const steps = page.getByRole("list", { name: "Progress" });
  await expect(steps.locator('[aria-current="step"]')).toHaveText("Seen");
  await expect(
    page.getByText(
      "Care is complete. Follow up with the student at school, then close the referral.",
    ),
  ).toBeVisible();
  const progress = page.getByRole("region", { name: "Progress" });
  await expect(progress).toContainText(setup.facility.name);
  await expect(progress).toContainText(`${setup.facility.contact}: +254 712 000777`);
  await expect(progress).toContainText("with Dr Otieno");
  await expect(progress).toContainText("Bring: SHA number and the referral slip");
  await expect(progress).toContainText("Written (consent form); the student agrees");
  await expect(progress).toContainText("Seen on time");
  const feedback = page.getByRole("region", { name: "Feedback from the clinical team" });
  await expect(feedback).toContainText("Four sessions completed. No further visits needed.");
  await expect(feedback).toContainText("Check in every two weeks");
  const timeline = page.getByRole("region", { name: "Timeline" });
  await expect(timeline.getByRole("listitem")).toHaveCount(2);
  await expect(timeline).toContainText("Accepted by the clinical team");
  await expect(page.getByRole("region", { name: "What you recorded" })).toContainText(
    "Sits alone at lunch since mid-term.",
  );
  const main = page.getByRole("main");
  await expect(main).not.toContainText("PHQ-9");
  await expect(main).not.toContainText("the nurse is on leave");
  expect(consoleErrors).toEqual([]);
});

test("a student going on their own has a slip, and another school's referral is not found", async ({
  page,
  context,
  undo,
}) => {
  const setup = await teacherWithSchool(undo);
  const own = await referral(setup, setup.students.amina.id, {
    status: "SELF_NAVIGATING",
    submittedAt: null,
    selfNavReason: "Prefers to go with her aunt",
  });
  const [elsewhere] = await db
    .insert(teacherReferral)
    .values({
      origin: "TEACHER",
      schoolId: setup.otherSchoolId,
      studentId: setup.students.other.id,
      urgency: "PRIORITY",
      service: "COUNSELLING",
      status: "CONSENT_PENDING",
    })
    .returning({ id: teacherReferral.id });
  required(elsewhere, "the other school's referral");

  await signInWithEmail(context, setup.email);
  await page.goto(getUrl(`/teacher/referrals/${own.id}`));
  await expect(page.getByRole("list", { name: "Progress" })).toHaveCount(0);
  await expect(page.getByText("The student is going to a facility on their own.")).toBeVisible();
  await expect(page.getByRole("region", { name: "Progress" })).toContainText(
    "No deadline: the student is going on their own",
  );
  await page.getByRole("link", { name: "Print the slip" }).click();
  await expect(page).toHaveURL(getUrl(`/teacher/referrals/${own.id}/slip`));

  const response = await page.goto(getUrl(`/teacher/referrals/${elsewhere.id}`));
  expect(response?.status()).toBe(404);
});

test("a referral closed before a visit says so, and a logged follow-up is no longer due", async ({
  page,
  context,
  undo,
}) => {
  const setup = await teacherWithSchool(undo);
  const { amina, brian } = setup.students;
  const declined = await referral(setup, amina.id, {
    status: "CLOSED",
    closedAt: hoursAgo(5),
    closureOutcome: "FAMILY_DECLINED",
  });
  const followUpDate = new Date(`${kenyaDay(new Date())}T00:00:00.000Z`);
  const seen = await referral(setup, brian.id, {
    status: "SEEN",
    facilityId: setup.facility.id,
    firstSeenAt: hoursAgo(20),
    followUpDate,
  });

  await signInWithEmail(context, setup.email);
  await page.goto(getUrl(`/teacher/referrals/${declined.id}`));
  await expect(page.getByText("Closed: Family declined.")).toBeVisible();
  await expect(page.getByRole("list", { name: "Progress" })).toHaveCount(0);
  await expect(page.getByRole("region", { name: "Progress" })).toContainText(
    "Closed before a visit",
  );

  await page.goto(getUrl("/teacher"));
  const action = page.getByRole("region", { name: "Needs your action" });
  await expect(action.getByRole("link")).toHaveText([new RegExp(`${brian.name}.*Follow-up due`)]);
  await db.insert(teacherReferralFollowUp).values({
    referralId: seen.id,
    loggedByTeacherId: setup.teacherId,
    type: "CHECK_IN",
    followUpDate,
  });
  await page.reload();
  await expect(action.getByRole("link")).toHaveCount(0);
  await expect(action).toContainText("Nothing to do right now.");
});
