import type { Page } from "@playwright/test";
import { addDays } from "date-fns";
import { and, eq } from "drizzle-orm";

import { db } from "#/db/client";
import { teacherReferral, teacherReferralEvent, teacherReferralFollowUp } from "#/db/schema";
import { kenyaDate } from "#/lib/teacher-referrals/form";
import { expect, test } from "#/tests/fixtures";
import { required, signInWithEmail } from "#/tests/helpers";
import { getUrl, searchRows, waitForHydration } from "#/tests/pages/helpers";
import { pickUser } from "#/tests/platform-routes";
import { hoursAgo, seedReferral, teacherWithSchool } from "#/tests/teacher-referral-setup";

const HOUR = 3600_000;
const today = () => kenyaDate(new Date());
const dateColumn = (date: string) => new Date(`${date}T00:00:00.000Z`);
const displayDate = (date: string) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });

async function referralRow(id: string) {
  const [row] = await db.select().from(teacherReferral).where(eq(teacherReferral.id, id));
  required(row, "the referral");
  return row;
}

async function eventsOf(id: string, type: typeof teacherReferralEvent.$inferSelect.type) {
  return db
    .select({
      actorRole: teacherReferralEvent.actorRole,
      fromStatus: teacherReferralEvent.fromStatus,
      toStatus: teacherReferralEvent.toStatus,
      payload: teacherReferralEvent.payload,
    })
    .from(teacherReferralEvent)
    .where(and(eq(teacherReferralEvent.referralId, id), eq(teacherReferralEvent.type, type)));
}

async function openReferral(page: Page, id: string) {
  await page.goto(getUrl(`/teacher/referrals/${id}`));
  await waitForHydration(page.getByRole("button").first());
}

const dialog = (page: Page, name: string) => page.getByRole("dialog", { name });

test("the clinical team asks, the teacher replies, and the wait is added to the deadline", async ({
  page,
  context,
  undo,
}) => {
  const member = await pickUser("CLINICAL_TEAM");
  const profile = await db.query.clinicalTeam.findFirst({
    where: (ct, { eq }) => eq(ct.id, member.identifier ?? ""),
    columns: { assignedHubId: true },
  });
  required(profile?.assignedHubId, "the clinical team member's hub");
  const setup = await teacherWithSchool(undo, { hubId: profile.assignedHubId });
  const referral = await seedReferral(setup, setup.students.amina.id, {
    status: "INFO_NEEDED",
    infoRequest: "Please confirm the escort's phone number.",
    infoRequestedAt: hoursAgo(5),
  });

  await signInWithEmail(context, setup.email);
  await openReferral(page, referral.id);
  await expect(page.getByText("The clinical team asks:")).toBeVisible();
  await page.getByRole("button", { name: "Reply to the clinical team" }).click();
  const reply = dialog(page, "Reply to the clinical team");
  await expect(reply).toContainText("Please confirm the escort's phone number.");
  await reply.getByRole("button", { name: "Send reply" }).click();
  await expect(reply.getByText("Write your reply.")).toBeVisible();
  await reply.getByLabel("Your reply").fill("The escort is the boarding master, 0712 000 666.");
  await reply.getByRole("button", { name: "Send reply" }).click();
  await expect(reply).toBeHidden();
  await expect(page.getByText("Reply sent. The deadline is running again.").first()).toBeVisible();
  await expect(page.getByRole("region", { name: "Timeline" })).toContainText(
    "The school replied: The escort is the boarding master, 0712 000 666.",
  );
  await expect(page.getByRole("button", { name: "Reply to the clinical team" })).toHaveCount(0);

  const row = await referralRow(referral.id);
  expect(row).toMatchObject({ status: "SUBMITTED", infoRequest: null, infoRequestedAt: null });
  // The five hours the referral waited on the school are added to its deadline.
  required(row.dueAt, "the new deadline");
  required(referral.dueAt, "the first deadline");
  const added = row.dueAt.getTime() - referral.dueAt.getTime();
  expect(added).toBeGreaterThan(5 * HOUR - 60_000);
  expect(added).toBeLessThan(5 * HOUR + 5 * 60_000);
  expect(await eventsOf(referral.id, "TEACHER_REPLIED")).toEqual([
    {
      actorRole: "TEACHER",
      fromStatus: "INFO_NEEDED",
      toStatus: "SUBMITTED",
      payload: { reply: "The escort is the boarding master, 0712 000 666." },
    },
  ]);

  // The clinical team sees the reply flagged in its queue.
  await signInWithEmail(context, member.email);
  await page.goto(getUrl("/ct/referrals"));
  await expect(page.getByText("Updated by the teacher", { exact: true }).first()).toBeVisible();
  await expect(await searchRows(page, referral.reference)).toContainText("Updated by the teacher");
});

test("the teacher records consent and the referral goes to the clinical team", async ({
  page,
  context,
  undo,
}) => {
  const setup = await teacherWithSchool(undo);
  const referral = await seedReferral(setup, setup.students.amina.id, {
    status: "CONSENT_PENDING",
    parentConsent: "NOT_YET",
    studentAssent: false,
    shaStatus: "UNKNOWN",
    submittedAt: null,
  });

  await signInWithEmail(context, setup.email);
  await openReferral(page, referral.id);
  // A stalled referral can only close as declined or left.
  await page.getByRole("button", { name: "Close the referral" }).click();
  const closing = dialog(page, "Close the referral");
  await expect(closing.getByRole("radio")).toHaveCount(2 + 3 + 5);
  await expect(closing.getByLabel("Family declined")).toBeVisible();
  await expect(closing.getByLabel("Student left the school")).toBeVisible();
  await expect(closing.getByLabel("Care completed")).toHaveCount(0);
  await closing.getByRole("button", { name: "Cancel" }).click();

  await page.getByRole("button", { name: "Record consent and send" }).click();
  const consent = dialog(page, "Record consent");
  await consent.getByLabel("By phone, with a witness").check();
  await consent.getByRole("button", { name: "Record consent and send" }).click();
  await expect(
    consent.getByText("Add the name of the witness to the phone consent."),
  ).toBeVisible();
  await expect(
    consent.getByText("Explain the referral to the student and record their agreement."),
  ).toBeVisible();
  await consent.getByLabel("Witness to the phone consent").fill("Deputy principal");
  await consent.getByLabel(/they agree/).check();
  await consent.getByLabel("Registered", { exact: true }).check();
  await consent.getByRole("button", { name: "Record consent and send" }).click();
  await expect(consent).toBeHidden();
  await expect(page.getByRole("region", { name: "Timeline" })).toContainText(
    "Consent recorded and sent to the clinical team",
  );

  const row = await referralRow(referral.id);
  expect(row).toMatchObject({
    status: "SUBMITTED",
    parentConsent: "PHONE_WITNESSED",
    consentWitness: "Deputy principal",
    studentAssent: true,
    shaStatus: "REGISTERED",
  });
  expect(row.submittedAt).not.toBeNull();
  expect(await eventsOf(referral.id, "CONSENT_RECORDED")).toHaveLength(1);
});

test("after a missed visit the teacher asks to rebook, and the deadline keeps running", async ({
  page,
  context,
  undo,
}) => {
  const setup = await teacherWithSchool(undo);
  const referral = await seedReferral(setup, setup.students.brian.id, {
    status: "DID_NOT_ATTEND",
    facilityId: setup.facility.id,
    facilityContactPerson: setup.facility.contact,
    appointmentAt: hoursAgo(4),
    appointmentWith: "Dr Otieno",
  });

  await signInWithEmail(context, setup.email);
  await openReferral(page, referral.id);
  await page.getByRole("button", { name: "Ask the clinical team to rebook" }).click();
  const rebook = dialog(page, "Ask the clinical team to rebook");
  await rebook
    .getByLabel("Why was the visit missed, and what has been solved?")
    .fill("No fare. The bursar will cover it.");
  await rebook.getByRole("button", { name: "Send request" }).click();
  await expect(rebook).toBeHidden();
  await expect(page.getByRole("region", { name: "Timeline" })).toContainText(
    "The school asked for a rebooking: No fare. The bursar will cover it.",
  );

  const row = await referralRow(referral.id);
  expect(row).toMatchObject({
    status: "ACCEPTED",
    facilityId: null,
    appointmentAt: null,
    appointmentWith: null,
    dueAt: referral.dueAt,
  });
});

test("a follow-up moves the reminder on, shows on the page and can alert the clinical team", async ({
  page,
  context,
  undo,
}) => {
  const setup = await teacherWithSchool(undo);
  const referral = await seedReferral(setup, setup.students.brian.id, {
    status: "SEEN",
    facilityId: setup.facility.id,
    firstSeenAt: hoursAgo(20),
    followUpDate: dateColumn(today()),
  });
  const next = kenyaDate(addDays(new Date(), 14));

  await signInWithEmail(context, setup.email);
  await page.goto(getUrl("/teacher"));
  const action = page.getByRole("region", { name: "Needs your action" });
  await expect(action.getByRole("link")).toHaveText([/Follow-up due/]);

  await openReferral(page, referral.id);
  await page.getByRole("button", { name: "Log a follow-up" }).click();
  const log = dialog(page, "Log a follow-up");
  await log.getByRole("radiogroup", { name: "Still attending care?" }).getByLabel("Yes").check();
  await log
    .getByRole("radiogroup", { name: "Attending school normally?" })
    .getByLabel("Partly")
    .check();
  await log
    .getByRole("radiogroup", { name: /rating/ })
    .getByLabel("2")
    .check();
  await log.getByLabel("Next follow-up date").fill(next);
  await log.getByLabel(/I am worried/).check();
  await log.getByRole("button", { name: "Save follow-up" }).click();
  await expect(log.getByText("Say what worries you, so the clinical team can act.")).toBeVisible();
  await log.getByLabel(/^Note/).fill("Stopped eating at lunch again.");
  await log.getByRole("button", { name: "Save follow-up" }).click();
  await expect(log).toBeHidden();

  const followUps = page.getByRole("region", { name: "Follow-ups" });
  await expect(followUps).toContainText(`Check-in · ${displayDate(today())}`);
  await expect(followUps).toContainText("Concern raised");
  await expect(followUps).toContainText(
    "In care: Yes · Attending school: Partly · Student's rating: 2 of 5",
  );
  await expect(page.getByRole("region", { name: "Progress" })).toContainText(displayDate(next));
  await expect(page.getByRole("region", { name: "Timeline" })).toContainText(
    "The school raised a concern: Stopped eating at lunch again.",
  );

  const [logged] = await db
    .select()
    .from(teacherReferralFollowUp)
    .where(eq(teacherReferralFollowUp.referralId, referral.id));
  expect(logged).toMatchObject({
    loggedByTeacherId: setup.teacherId,
    type: "CHECK_IN",
    followUpDate: dateColumn(today()),
    stillInCare: true,
    seenAtFacility: null,
    schoolAttendance: "PARTLY",
    studentRating: 2,
    note: "Stopped eating at lunch again.",
    concernRaised: true,
  });
  expect((await referralRow(referral.id)).followUpDate).toEqual(dateColumn(next));
  expect(await eventsOf(referral.id, "CONCERN_RAISED")).toHaveLength(1);

  await page.goto(getUrl("/teacher"));
  await expect(action).toContainText("Nothing to do right now.");
});

test("the teacher closes a completed referral with a closing check", async ({
  page,
  context,
  undo,
}) => {
  const setup = await teacherWithSchool(undo);
  const referral = await seedReferral(setup, setup.students.amina.id, {
    status: "CARE_COMPLETED",
    facilityId: setup.facility.id,
    firstSeenAt: hoursAgo(200),
    followUpDate: dateColumn(today()),
    feedbackNextStep: "Four sessions completed.",
  });

  await signInWithEmail(context, setup.email);
  await openReferral(page, referral.id);
  await page.getByRole("button", { name: "Close the referral" }).click();
  const closing = dialog(page, "Close the referral");
  const outcome = closing.getByRole("radiogroup", { name: "Outcome" });
  await expect(outcome.getByRole("radio")).toHaveCount(4);
  await outcome.getByLabel("Care completed").check();
  await closing
    .getByRole("radiogroup", { name: /rating/ })
    .getByLabel("4")
    .check();
  await closing.getByRole("button", { name: "Close referral" }).click();
  await expect(
    closing.getByText("Confirm the outcome is recorded and the student knows they can come back."),
  ).toBeVisible();
  await closing.getByLabel(/The outcome is recorded/).check();
  await closing.getByRole("button", { name: "Close referral" }).click();
  await expect(closing).toBeHidden();

  await expect(page.getByText("Closed: Care completed.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Request Shamiri support" })).toHaveCount(0);
  await expect(page.getByRole("region", { name: "Follow-ups" })).toContainText("Closing check");
  const row = await referralRow(referral.id);
  expect(row).toMatchObject({
    status: "CLOSED",
    closureOutcome: "CARE_COMPLETED",
    followUpDate: null,
  });
  expect(row.closedAt).not.toBeNull();
  const [check] = await db
    .select({ type: teacherReferralFollowUp.type, rating: teacherReferralFollowUp.studentRating })
    .from(teacherReferralFollowUp)
    .where(eq(teacherReferralFollowUp.referralId, referral.id));
  expect(check).toEqual({ type: "CLOSING", rating: 4 });
});

test("a student who went alone is followed by the teacher, then closed as seen", async ({
  page,
  context,
  undo,
}) => {
  const setup = await teacherWithSchool(undo);
  const referral = await seedReferral(setup, setup.students.amina.id, {
    status: "SELF_NAVIGATING",
    urgency: "ROUTINE",
    submittedAt: null,
    followUpDate: dateColumn(kenyaDate(addDays(new Date(), 10))),
  });
  // Its first event is 30 hours old, as a paper form's would be before it was typed in today.
  const madeOn = kenyaDate(hoursAgo(30));

  await signInWithEmail(context, setup.email);
  await openReferral(page, referral.id);
  // Nobody at the clinical team follows it, so there is no one to alert or ask for support.
  await expect(page.getByRole("button", { name: "Request Shamiri support" })).toHaveCount(0);
  await page.getByRole("button", { name: "Log a follow-up" }).click();
  const log = dialog(page, "Log a follow-up");
  await expect(log.getByLabel(/I am worried/)).toHaveCount(0);
  await expect(log.getByText("Still attending care?")).toHaveCount(0);
  // The planned date is kept, and cannot be dropped while the teacher alone follows the student.
  const nextDate = log.getByLabel("Next follow-up date");
  await expect(nextDate).toHaveValue(kenyaDate(addDays(new Date(), 10)));
  await nextDate.fill("");
  await log.getByRole("button", { name: "Save follow-up" }).click();
  await expect(
    log.getByText(
      "Set the next follow-up date. You follow this student until you close the referral.",
    ),
  ).toBeVisible();
  await nextDate.fill(kenyaDate(addDays(new Date(), 7)));
  await log.getByLabel(/^Date/).fill(madeOn);
  await log
    .getByRole("radiogroup", { name: "Has the student been seen at a facility?" })
    .getByLabel("Yes")
    .check();
  await log.getByRole("button", { name: "Save follow-up" }).click();
  await expect(log).toBeHidden();
  await expect(page.getByRole("region", { name: "Follow-ups" })).toContainText(
    `Check-in · ${displayDate(madeOn)}`,
  );
  await expect(page.getByRole("region", { name: "Follow-ups" })).toContainText(
    "Seen at a facility: Yes",
  );

  await page.getByRole("button", { name: "Close the referral" }).click();
  const closing = dialog(page, "Close the referral");
  await closing.getByLabel("Seen, went on their own").check();
  await closing.getByLabel(/The outcome is recorded/).check();
  await closing.getByRole("button", { name: "Close referral" }).click();
  await expect(closing).toBeHidden();
  await expect(page.getByText("Closed: Seen, went on their own.")).toBeVisible();
  expect(await referralRow(referral.id)).toMatchObject({
    status: "CLOSED",
    closureOutcome: "SEEN_SELF_NAVIGATING",
  });
});

test("a referral the student took on their own shows no clinical team progress once closed", async ({
  page,
  context,
  undo,
}) => {
  const setup = await teacherWithSchool(undo);
  const referral = await seedReferral(setup, setup.students.amina.id, {
    status: "CLOSED",
    submittedAt: null,
    closedAt: new Date(),
    closureOutcome: "CONTINUING_CARE_PRIVATELY",
  });

  await signInWithEmail(context, setup.email);
  await openReferral(page, referral.id);
  await expect(page.getByText("No deadline: it was not sent to the clinical team")).toBeVisible();
  await expect(page.getByRole("list", { name: "Progress" })).toHaveCount(0);
});

test("the teacher asks Shamiri for support, and the clinical team sees it flagged", async ({
  page,
  context,
  undo,
}) => {
  const member = await pickUser("CLINICAL_TEAM");
  const profile = await db.query.clinicalTeam.findFirst({
    where: (ct, { eq }) => eq(ct.id, member.identifier ?? ""),
    columns: { assignedHubId: true },
  });
  required(profile?.assignedHubId, "the clinical team member's hub");
  const setup = await teacherWithSchool(undo, { hubId: profile.assignedHubId });
  const referral = await seedReferral(setup, setup.students.amina.id, {});

  await signInWithEmail(context, setup.email);
  await openReferral(page, referral.id);
  await page.getByRole("button", { name: "Request Shamiri support" }).click();
  const support = dialog(page, "Request Shamiri support");
  await support.getByLabel(/stuck after two attempts/).check();
  await support.getByLabel(/What is happening/).fill("No reply from the clinical team in a week.");
  await support.getByRole("button", { name: "Send request" }).click();
  await expect(support).toBeHidden();
  await expect(page.getByText("Support request sent to the clinical team").first()).toBeVisible();
  await expect(page.getByRole("region", { name: "Timeline" })).toContainText(
    "Asked Shamiri for support: The referral is stuck after two attempts with the clinical team",
  );
  expect(await eventsOf(referral.id, "SUPPORT_REQUESTED")).toEqual([
    {
      actorRole: "TEACHER",
      fromStatus: null,
      toStatus: null,
      payload: { reason: "STUCK", note: "No reply from the clinical team in a week." },
    },
  ]);
  expect((await referralRow(referral.id)).status).toBe("SUBMITTED");

  await signInWithEmail(context, member.email);
  await page.goto(getUrl("/ct/referrals"));
  await expect(await searchRows(page, referral.reference)).toContainText("Updated by the teacher");
});
