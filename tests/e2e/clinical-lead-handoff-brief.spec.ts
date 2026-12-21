import type { Page } from "@playwright/test";
import { eq, sql } from "drizzle-orm";

import { db } from "#/db/client";
import type { ReferralUrgency } from "#/db/enums";
import {
  clinicalCaseReview,
  clinicalCaseTermination,
  clinicalScreeningInfo,
  clinicalSessionAttendance,
  school,
  student,
  teacherReferral,
  teacherReferralBrief,
  teacherReferralClinicalNote,
  teacherReferralEvent,
} from "#/db/schema";
import { addClinicalSession, openCaseAction } from "#/tests/clinical-helpers";
import { expect, test, type Undo } from "#/tests/fixtures";
import { required, signIn, uniqueSuffix } from "#/tests/helpers";
import { getUrl, searchRows, waitForHydration } from "#/tests/pages/helpers";
import { pickUser } from "#/tests/platform-routes";
import { seedReferral, teacherWithSchool } from "#/tests/teacher-referral-setup";

const toast = (page: Page, text: string) =>
  page.getByRole("region", { name: "Notifications" }).getByText(text);

const NOTE = "Disclosed self-harm in session three; monitor closely.";

async function clinicalLead() {
  const lead = await pickUser("CLINICAL_LEAD");
  const profile = await db.query.clinicalLead.findFirst({
    where: (cl, { eq }) => eq(cl.id, lead.identifier ?? ""),
    columns: { id: true, assignedHubId: true },
  });
  required(profile?.assignedHubId, "the clinical lead's hub");
  return { email: lead.email, id: profile.id, hubId: profile.assignedHubId };
}

/** A teacher's school in the lead's hub, and a case of the lead's for one of its students. */
async function leadCase(undo: Undo, student: "amina" | "brian" | "other" = "amina") {
  const lead = await clinicalLead();
  const setup = await teacherWithSchool(undo, { hubId: lead.hubId });
  const pseudonym = `E2E Brief ${uniqueSuffix()}`;
  const [kase] = await db
    .insert(clinicalScreeningInfo)
    .values({
      studentId: setup.students[student].id,
      clinicalLeadId: lead.id,
      caseStatus: "Active",
      riskStatus: "No",
      pseudonym,
    })
    .returning();
  required(kase, "the case");
  return { lead, setup, kase, pseudonym };
}

type LeadCase = Awaited<ReturnType<typeof leadCase>>;

/** A brief as the lead's form saves it. */
async function seedBrief(
  { lead, setup, kase }: LeadCase,
  urgency: ReferralUrgency = "URGENT",
  executor: Pick<typeof db, "insert"> = db,
) {
  const [row] = await executor
    .insert(teacherReferral)
    .values({
      origin: "CLINICAL_LEAD",
      schoolId: setup.schoolId,
      studentId: kase.studentId,
      caseId: kase.id,
      clinicalLeadId: lead.id,
      urgency,
      service: "COUNSELLING",
      status: "BRIEF_SENT",
    })
    .returning({ id: teacherReferral.id, reference: teacherReferral.reference });
  required(row, "the brief");
  await executor
    .insert(teacherReferralBrief)
    .values({ referralId: row.id, parentScript: "Call her." });
  await executor.insert(teacherReferralEvent).values({
    referralId: row.id,
    actorRole: "CLINICAL_LEAD",
    actorId: lead.id,
    type: "CREATED",
    audience: "ALL",
    toStatus: "BRIEF_SENT",
  });
  return row;
}

/** A session the student attended, for the case to be terminated at; the termination is undone. */
async function terminable(undo: Undo, caseId: string) {
  await addClinicalSession(caseId, "S1");
  undo(async () => {
    const terminations = await db
      .select({ id: clinicalCaseTermination.id })
      .from(clinicalCaseTermination)
      .where(eq(clinicalCaseTermination.caseId, caseId));
    for (const { id } of terminations) {
      await db.delete(clinicalCaseReview).where(eq(clinicalCaseReview.terminationId, id));
    }
    await db.delete(clinicalCaseTermination).where(eq(clinicalCaseTermination.caseId, caseId));
    await db.delete(clinicalSessionAttendance).where(eq(clinicalSessionAttendance.caseId, caseId));
  });
}

/** Fills in the lead's Terminate Case dialog and returns its submit button. */
async function terminateDialog(page: Page, pseudonym: string) {
  await myCase(page, pseudonym);
  await openCaseAction(page, pseudonym, "Terminate case");
  const dialog = page.getByRole("dialog", { name: "Terminate Case" });
  await dialog.getByRole("combobox").filter({ hasText: "Select session" }).click();
  await page.getByRole("option", { name: /^S1 / }).click();
  await dialog.getByRole("combobox").filter({ hasText: "Student no-show" }).click();
  await page.getByRole("option", { name: "Student refused to return to sessions" }).click();
  await dialog.getByRole("textbox", { name: /Termination Explanation/ }).fill("e2e brief");
  return dialog.getByRole("button", { name: "Terminate Case" });
}

async function myCase(page: Page, pseudonym: string) {
  await page.goto(getUrl("/cl/clinical"));
  const row = await searchRows(page, pseudonym);
  await expect(row).toHaveCount(1);
  return row;
}

async function openCase(page: Page, pseudonym: string) {
  const row = await myCase(page, pseudonym);
  const show = row.getByRole("button", { name: "Show details" });
  await waitForHydration(show);
  await show.click();
  return page.getByRole("region", { name: "Referral" });
}

async function referralOf(caseId: string) {
  return db.query.teacherReferral.findFirst({ where: (r, { eq }) => eq(r.caseId, caseId) });
}

async function eventsOf(referralId: string) {
  return db
    .select({
      type: teacherReferralEvent.type,
      actorRole: teacherReferralEvent.actorRole,
      fromStatus: teacherReferralEvent.fromStatus,
      toStatus: teacherReferralEvent.toStatus,
    })
    .from(teacherReferralEvent)
    .where(eq(teacherReferralEvent.referralId, referralId))
    .orderBy(teacherReferralEvent.createdAt);
}

/** Resolves once the teacher's page has recorded that the brief was opened. */
function briefOpenedPost(page: Page, referralId: string) {
  return page.waitForResponse(
    (response) =>
      response.request().method() === "POST" &&
      response.request().headers()["next-action"] !== undefined &&
      (response.request().postData() ?? "").includes(referralId),
  );
}

test("a clinical lead escalates a case to the school's teacher with a handoff brief", async ({
  page,
  context,
  undo,
}) => {
  const lc = await leadCase(undo);
  const { lead, setup, kase, pseudonym } = lc;

  await signIn(context, lead.email);
  const panel = await openCase(page, pseudonym);
  await panel.getByRole("button", { name: "Escalate to school teacher" }).click();
  const form = page.getByRole("dialog", { name: "Escalate to school teacher" });
  await form.getByLabel("Psychiatry review").check();
  // An emergency is acted on at once, not handed to the teacher to confirm.
  await expect(form.getByLabel(/^Emergency/)).toHaveCount(0);
  await expect(form).toContainText("An emergency cannot wait for a brief");
  await form.getByLabel("Urgent: seen within 72 hours").check();
  await form.getByLabel("Parent or guardian contact").fill("Mother, 0712 345 678");
  await form.getByLabel("What to tell the parent").fill("Shamiri suggests a check at the clinic.");
  await form.getByLabel("What to tell the student").fill("You are not in trouble.");
  await form.getByLabel("Warning signs to watch for").fill("Withdrawal, missed meals.");
  await form.getByLabel("What not to disclose").fill("Anything from the sessions.");
  await form.getByLabel("Practical notes").fill("Boards; the matron can escort.");
  await form.getByLabel(/Clinical note/).fill(NOTE);
  await form.getByRole("button", { name: "Send brief" }).click();
  await expect(toast(page, "Brief sent to the school's teacher")).toBeVisible();
  await expect(form).toBeHidden();

  const referral = await referralOf(kase.id);
  required(referral, "the referral");
  expect(referral).toMatchObject({
    origin: "CLINICAL_LEAD",
    status: "BRIEF_SENT",
    schoolId: setup.schoolId,
    studentId: setup.students.amina.id,
    clinicalLeadId: lead.id,
    urgency: "URGENT",
    service: "PSYCHIATRY_REVIEW",
    guardianContact: "Mother, 0712 345 678",
    signs: [],
    submittedAt: null,
  });
  const [brief] = await db
    .select()
    .from(teacherReferralBrief)
    .where(eq(teacherReferralBrief.referralId, referral.id));
  expect(brief).toMatchObject({
    parentScript: "Shamiri suggests a check at the clinic.",
    studentScript: "You are not in trouble.",
    warningSigns: "Withdrawal, missed meals.",
    doNotDisclose: "Anything from the sessions.",
    practicalNotes: "Boards; the matron can escort.",
  });
  const notes = await db
    .select({ note: teacherReferralClinicalNote.note })
    .from(teacherReferralClinicalNote)
    .where(eq(teacherReferralClinicalNote.referralId, referral.id));
  expect(notes).toEqual([{ note: NOTE }]);
  expect(await eventsOf(referral.id)).toEqual([
    { type: "CREATED", actorRole: "CLINICAL_LEAD", fromStatus: null, toStatus: "BRIEF_SENT" },
  ]);
  // The case keeps its status and holder.
  const [after] = await db
    .select()
    .from(clinicalScreeningInfo)
    .where(eq(clinicalScreeningInfo.id, kase.id));
  expect(after).toEqual(kase);

  // The tag is on the case, and the case cannot be escalated again.
  await expect(panel).toContainText("Referral: Brief sent");
  await expect(panel.getByRole("button", { name: "Escalate to school teacher" })).toBeDisabled();
  await expect(panel).toContainText(
    `This student already has an open referral, ${referral.reference}.`,
  );
  await expect(await myCase(page, pseudonym)).toContainText("Referral: Brief sent");

  await signIn(context, (await pickUser("CLINICAL_TEAM")).email);
  await page.goto(getUrl("/ct/clinical"));
  await expect(await searchRows(page, pseudonym)).toContainText("Referral: Brief sent");

  // The teacher opens the brief twice at once: it is recorded once.
  await signIn(context, setup.email);
  const second = await context.newPage();
  const recorded = [briefOpenedPost(page, referral.id), briefOpenedPost(second, referral.id)];
  const [response] = await Promise.all([
    page.goto(getUrl(`/teacher/referrals/${referral.id}`)),
    second.goto(getUrl(`/teacher/referrals/${referral.id}`)),
  ]);
  await Promise.all(recorded);
  await second.close();
  const opened = (await eventsOf(referral.id)).filter((e) => e.type === "BRIEF_OPENED");
  expect(opened).toEqual([
    { type: "BRIEF_OPENED", actorRole: "TEACHER", fromStatus: null, toStatus: null },
  ]);
  const handoff = page.getByRole("region", { name: "Handoff brief" });
  await expect(handoff).toContainText("Shamiri suggests a check at the clinic.");
  await expect(handoff).toContainText("Anything from the sessions.");
  // The clinical note is in neither the server's HTML nor the page.
  expect(await response?.text()).not.toContain(NOTE);
  expect(await page.content()).not.toContain(NOTE);
  await page.reload();
  await expect(page.getByRole("region", { name: "Timeline" })).toContainText(
    "The teacher opened the brief",
  );

  // The teacher confirms it, and it goes to the clinical team.
  const confirm = page.getByRole("button", { name: "Confirm the brief" });
  await waitForHydration(confirm);
  await confirm.click();
  const dialog = page.getByRole("dialog", { name: "Confirm the brief" });
  await dialog.getByLabel(/The principal has approved this referral/).check();
  await dialog.getByLabel(/I explained the referral to the student/).check();
  await dialog.getByLabel("Written (consent form)").check();
  await dialog.getByLabel("Registered", { exact: true }).check();
  await dialog.getByLabel("Who will go with the student?").fill("The matron");
  await dialog.getByRole("button", { name: "Confirm the brief" }).click();
  await expect(toast(page, "Brief confirmed and sent to the clinical team")).toBeVisible();
  await expect(dialog).toBeHidden();

  const sent = await referralOf(kase.id);
  expect(sent).toMatchObject({
    status: "SUBMITTED",
    principalApproved: true,
    studentAssent: true,
    parentConsent: "WRITTEN",
    shaStatus: "REGISTERED",
    escort: "The matron",
  });
  expect(sent?.submittedAt).toBeInstanceOf(Date);
  expect(sent?.followUpDate).toBeInstanceOf(Date);
  expect((await eventsOf(referral.id)).map((e) => [e.type, e.toStatus])).toEqual([
    ["CREATED", "BRIEF_SENT"],
    ["BRIEF_OPENED", null],
    ["CONFIRMED", "SUBMITTED"],
  ]);

  // The clinical team reads the brief and the lead's clinical note.
  await signIn(context, (await pickUser("CLINICAL_TEAM")).email);
  await page.goto(getUrl(`/ct/referrals/${referral.id}`));
  await expect(page.getByRole("region", { name: "Handoff brief" })).toContainText(
    "Withdrawal, missed meals.",
  );
  await expect(
    page.getByRole("region", { name: "Clinical note from the clinical lead" }),
  ).toContainText(NOTE);
  await expect(page.getByRole("region", { name: "What the teacher noticed" })).toHaveCount(0);

  await signIn(context, lead.email);
  await expect(await myCase(page, pseudonym)).toContainText("Referral: New");
});

test("a brief confirmed without the parent's consent waits, and once closed the case shows it", async ({
  page,
  context,
  undo,
}) => {
  const lc = await leadCase(undo);
  const brief = await seedBrief(lc);

  await signIn(context, lc.setup.email);
  await page.goto(getUrl(`/teacher/referrals/${brief.id}`));
  const confirm = page.getByRole("button", { name: "Confirm the brief" });
  await waitForHydration(confirm);
  await confirm.click();
  const dialog = page.getByRole("dialog", { name: "Confirm the brief" });
  await dialog.getByLabel(/The principal has approved this referral/).check();
  await dialog.getByLabel("Not yet, refused or unreachable").check();
  await dialog.getByLabel("Unknown", { exact: true }).check();
  await expect(dialog.getByLabel(/prefers to go to a facility on their own/)).toHaveCount(0);
  await dialog.getByRole("button", { name: "Confirm the brief" }).click();
  await expect(
    toast(page, "Saved as consent pending. The clinical team starts work once consent is in."),
  ).toBeVisible();
  expect(await referralOf(lc.kase.id)).toMatchObject({
    status: "CONSENT_PENDING",
    parentConsent: "NOT_YET",
    submittedAt: null,
  });
  expect((await eventsOf(brief.id)).map((e) => [e.type, e.toStatus]).at(-1)).toEqual([
    "CONFIRMED",
    "CONSENT_PENDING",
  ]);

  // The clinical team closes it: the case shows the referral closed, and can be escalated again.
  await signIn(context, (await pickUser("CLINICAL_TEAM")).email);
  await page.goto(getUrl(`/ct/referrals/${brief.id}`));
  const close = page.getByRole("button", { name: "Close the referral" });
  await waitForHydration(close);
  await close.click();
  const closing = page.getByRole("dialog", { name: "Close the referral" });
  await closing.getByLabel("Family declined").check();
  await closing.getByRole("button", { name: "Close referral" }).click();
  await expect(closing).toBeHidden();

  await signIn(context, lc.lead.email);
  const panel = await openCase(page, lc.pseudonym);
  await expect(panel).toContainText("Referral closed");
  await expect(panel.getByRole("button", { name: "Escalate to school teacher" })).toBeEnabled();
});

test("the teacher records that the student will go on their own", async ({
  page,
  context,
  undo,
}) => {
  const lc = await leadCase(undo);
  const brief = await seedBrief(lc);

  await signIn(context, lc.setup.email);
  await page.goto(getUrl(`/teacher/referrals/${brief.id}`));
  const confirm = page.getByRole("button", { name: "Confirm the brief" });
  await waitForHydration(confirm);
  await confirm.click();
  const dialog = page.getByRole("dialog", { name: "Confirm the brief" });
  await dialog.getByLabel(/The principal has approved this referral/).check();
  await dialog.getByLabel(/I explained the referral to the student/).check();
  await dialog.getByLabel("Written (consent form)").check();
  await dialog.getByLabel("Not registered: steps given to the family").check();
  await dialog.getByLabel(/prefers to go to a facility on their own/).check();
  await dialog.getByLabel("Reason (no clinical detail)").fill("Family prefers their own doctor");
  await dialog.getByLabel(/I have agreed this with the student/).check();
  await dialog.getByRole("button", { name: "Confirm the brief" }).click();
  await expect(toast(page, "Recorded. Give the student the referral details.")).toBeVisible();

  expect(await referralOf(lc.kase.id)).toMatchObject({
    status: "SELF_NAVIGATING",
    selfNavReason: "Family prefers their own doctor",
    submittedAt: null,
  });
  expect((await eventsOf(brief.id)).map((e) => [e.type, e.toStatus]).at(-1)).toEqual([
    "SELF_NAVIGATION",
    "SELF_NAVIGATING",
  ]);
});

test("a case cannot be escalated without a teacher who can sign in, for a student off the register, when terminated or with an open referral", async ({
  page,
  context,
  undo,
}) => {
  // The other school in the hub has no teacher.
  const noTeacher = await leadCase(undo, "other");
  const open = await leadCase(undo, "brian");
  const referral = await seedReferral(open.setup, open.setup.students.brian.id, {});
  // The school dropped out: its teacher can no longer sign in.
  const droppedSchool = await leadCase(undo);
  await db
    .update(school)
    .set({ droppedOut: true })
    .where(eq(school.id, droppedSchool.setup.schoolId));
  const droppedStudent = await leadCase(undo);
  await db
    .update(student)
    .set({ droppedOut: true })
    .where(eq(student.id, droppedStudent.kase.studentId));
  const terminated = await leadCase(undo);
  await db
    .update(clinicalScreeningInfo)
    .set({ caseStatus: "Terminated" })
    .where(eq(clinicalScreeningInfo.id, terminated.kase.id));

  await signIn(context, noTeacher.lead.email);
  let panel = await openCase(page, noTeacher.pseudonym);
  await expect(panel.getByRole("button", { name: "Escalate to school teacher" })).toBeDisabled();
  await expect(panel).toContainText("The school has no teacher on the platform. Add one first.");

  panel = await openCase(page, open.pseudonym);
  await expect(panel.getByRole("button", { name: "Escalate to school teacher" })).toBeDisabled();
  await expect(panel).toContainText(
    `This student already has an open referral, ${referral.reference}.`,
  );

  for (const [kase, reason] of [
    [droppedSchool, "This school is no longer on the programme."],
    [droppedStudent, "This student is no longer on the school's register."],
    [terminated, "This case is terminated."],
  ] as const) {
    panel = await openCase(page, kase.pseudonym);
    await expect(panel.getByRole("button", { name: "Escalate to school teacher" })).toBeDisabled();
    await expect(panel).toContainText(reason);
  }
});

test("the teacher closes a brief that cannot be confirmed, and the case can be escalated again", async ({
  page,
  context,
  undo,
}) => {
  const lc = await leadCase(undo);
  const brief = await seedBrief(lc);

  await signIn(context, lc.setup.email);
  await page.goto(getUrl(`/teacher/referrals/${brief.id}`));
  const close = page.getByRole("button", { name: "Close the referral" });
  await waitForHydration(close);
  await close.click();
  const closing = page.getByRole("dialog", { name: "Close the referral" });
  const outcome = closing.getByRole("radiogroup", { name: "Outcome" });
  await expect(outcome.getByRole("radio")).toHaveCount(2);
  await outcome.getByLabel("Family declined").check();
  await closing
    .getByRole("radiogroup", { name: /rating/ })
    .getByLabel("3")
    .check();
  await closing.getByLabel(/The outcome is recorded/).check();
  await closing.getByRole("button", { name: "Close referral" }).click();
  await expect(closing).toBeHidden();
  expect(await referralOf(lc.kase.id)).toMatchObject({
    status: "CLOSED",
    closureOutcome: "FAMILY_DECLINED",
  });

  await signIn(context, lc.lead.email);
  const panel = await openCase(page, lc.pseudonym);
  await expect(panel).toContainText("Referral closed");
  await expect(panel.getByRole("button", { name: "Escalate to school teacher" })).toBeEnabled();
});

test("abuse in a brief goes to the clinical team without the parent's consent", async ({
  page,
  context,
  undo,
}) => {
  const lc = await leadCase(undo);
  const brief = await seedBrief(lc);

  await signIn(context, lc.setup.email);
  await page.goto(getUrl(`/teacher/referrals/${brief.id}`));
  const confirm = page.getByRole("button", { name: "Confirm the brief" });
  await waitForHydration(confirm);
  await confirm.click();
  const dialog = page.getByRole("dialog", { name: "Confirm the brief" });
  await dialog.getByLabel(/The principal has approved this referral/).check();
  await dialog.getByLabel("Not yet, refused or unreachable").check();
  await dialog.getByLabel("Unknown", { exact: true }).check();
  await dialog.getByLabel(/suspected or disclosed abuse/).check();
  await dialog.getByRole("button", { name: "Confirm the brief" }).click();
  await expect(
    dialog.getByText("Tell the principal or the Children's Officer today, then tick this."),
  ).toBeVisible();
  await dialog
    .getByLabel(/The principal \(or the Children's Officer\) has been told today/)
    .check();
  await dialog.getByRole("button", { name: "Confirm the brief" }).click();
  await expect(toast(page, "Brief confirmed and sent to the clinical team")).toBeVisible();

  const sent = await referralOf(lc.kase.id);
  expect(sent).toMatchObject({
    status: "SUBMITTED",
    parentConsent: "NOT_YET",
    abuseConcern: true,
    reportedToPrincipal: true,
    parentMayHarm: false,
  });
  expect(sent?.submittedAt).toBeInstanceOf(Date);
});

test("a brief whose case was terminated since it was sent can only be closed", async ({
  page,
  context,
  undo,
}) => {
  const lc = await leadCase(undo);
  const brief = await seedBrief(lc);

  await signIn(context, lc.setup.email);
  await page.goto(getUrl(`/teacher/referrals/${brief.id}`));
  const confirm = page.getByRole("button", { name: "Confirm the brief" });
  await waitForHydration(confirm);
  await confirm.click();
  const dialog = page.getByRole("dialog", { name: "Confirm the brief" });
  await dialog.getByLabel(/The principal has approved this referral/).check();
  await dialog.getByLabel(/I explained the referral to the student/).check();
  await dialog.getByLabel("Written (consent form)").check();
  await dialog.getByLabel("Registered", { exact: true }).check();
  // The lead terminates the case while the teacher fills the form in.
  await db
    .update(clinicalScreeningInfo)
    .set({ caseStatus: "Terminated" })
    .where(eq(clinicalScreeningInfo.id, lc.kase.id));
  await dialog.getByRole("button", { name: "Confirm the brief" }).click();
  await expect(
    toast(
      page,
      "Shamiri has closed this case, so the brief can no longer be confirmed. Shamiri's clinical lead will withdraw it.",
    ),
  ).toBeVisible();
  expect(await referralOf(lc.kase.id)).toMatchObject({ status: "BRIEF_SENT", submittedAt: null });
  expect((await eventsOf(brief.id)).map((e) => e.type)).not.toContain("CONFIRMED");

  // Back on the page, the teacher sees why before filling anything in, and no Confirm.
  await page.reload();
  await expect(
    page.getByText("Shamiri has closed this case, so the brief can no longer be confirmed."),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Confirm the brief" })).toHaveCount(0);

  // The lead withdraws it, with a reason that is true, and the student is free to be referred again.
  await signIn(context, lc.lead.email);
  const panel = await openCase(page, lc.pseudonym);
  await panel.getByRole("button", { name: "Withdraw the brief" }).click();
  const withdrawing = page.getByRole("dialog", { name: "Withdraw the brief" });
  await withdrawing.getByRole("button", { name: "Withdraw brief" }).click();
  await expect(toast(page, "Brief withdrawn")).toBeVisible();
  await expect(panel).toContainText("Referral closed");
  await expect(panel.getByRole("button", { name: "Withdraw the brief" })).toHaveCount(0);
  expect(await referralOf(lc.kase.id)).toMatchObject({
    status: "CLOSED",
    closureOutcome: "BRIEF_WITHDRAWN",
  });
  expect((await eventsOf(brief.id)).at(-1)).toMatchObject({
    type: "CLOSED",
    actorRole: "CLINICAL_LEAD",
    fromStatus: "BRIEF_SENT",
    toStatus: "CLOSED",
  });

  await signIn(context, lc.setup.email);
  await page.goto(getUrl(`/teacher/referrals/${brief.id}`));
  await expect(page.getByText("Closed: Withdrawn by Shamiri").first()).toBeVisible();
});

test("a brief the teacher has confirmed can no longer be withdrawn", async ({
  page,
  context,
  undo,
}) => {
  const lc = await leadCase(undo);
  const brief = await seedBrief(lc);

  await signIn(context, lc.lead.email);
  const panel = await openCase(page, lc.pseudonym);
  await panel.getByRole("button", { name: "Withdraw the brief" }).click();
  // The teacher confirms it while the lead has the dialog open.
  await db
    .update(teacherReferral)
    .set({ status: "SUBMITTED", submittedAt: new Date() })
    .where(eq(teacherReferral.id, brief.id));
  await page
    .getByRole("dialog", { name: "Withdraw the brief" })
    .getByRole("button", { name: "Withdraw brief" })
    .click();
  await expect(
    toast(page, "The teacher has already acted on this brief. Refresh the page."),
  ).toBeVisible();
  expect(await referralOf(lc.kase.id)).toMatchObject({ status: "SUBMITTED", closedAt: null });
});

test("a case referred on to another lead takes its brief with it: the new lead can withdraw it", async ({
  page,
  context,
  undo,
}) => {
  const lc = await leadCase(undo);
  const brief = await seedBrief(lc);
  // Another lead sent the brief, then referred the case on to this one.
  const sender = await db.query.clinicalLead.findFirst({
    where: (cl, { ne }) => ne(cl.id, lc.lead.id),
    columns: { id: true },
  });
  required(sender, "another clinical lead");
  await db
    .update(teacherReferral)
    .set({ clinicalLeadId: sender.id })
    .where(eq(teacherReferral.id, brief.id));

  await signIn(context, lc.lead.email);
  const panel = await openCase(page, lc.pseudonym);
  await panel.getByRole("button", { name: "Withdraw the brief" }).click();
  await page
    .getByRole("dialog", { name: "Withdraw the brief" })
    .getByRole("button", { name: "Withdraw brief" })
    .click();
  await expect(toast(page, "Brief withdrawn")).toBeVisible();
  expect(await referralOf(lc.kase.id)).toMatchObject({
    status: "CLOSED",
    closureOutcome: "BRIEF_WITHDRAWN",
  });
});

test("a recent sexual assault turns a brief into an emergency for post-rape care", async ({
  page,
  context,
  undo,
}) => {
  const lc = await leadCase(undo);
  const brief = await seedBrief(lc);

  await signIn(context, lc.setup.email);
  await page.goto(getUrl(`/teacher/referrals/${brief.id}`));
  const confirm = page.getByRole("button", { name: "Confirm the brief" });
  await waitForHydration(confirm);
  await confirm.click();
  const dialog = page.getByRole("dialog", { name: "Confirm the brief" });
  await dialog.getByLabel("Not yet, refused or unreachable").check();
  await dialog.getByLabel("Unknown", { exact: true }).check();
  await dialog.getByLabel(/suspected or disclosed abuse/).check();
  await expect(dialog).toContainText("Report today, not just refer.");
  await dialog.getByLabel("Sexual assault in the last 72 hours.").check();
  await expect(dialog).toContainText("PEP to prevent HIV must start within 72 hours.");
  await dialog.getByRole("button", { name: "Confirm the brief" }).click();
  await expect(toast(page, "Brief confirmed and sent to the clinical team")).toBeVisible();

  const sent = await referralOf(lc.kase.id);
  expect(sent).toMatchObject({
    status: "SUBMITTED",
    urgency: "EMERGENCY",
    service: "GBV_POST_RAPE_CARE",
    sexualAssault72h: true,
    abuseConcern: true,
  });
  required(sent?.submittedAt, "the submitted time");
  expect(sent.dueAt?.getTime()).toBe(sent.submittedAt.getTime() + 60 * 60 * 1000);
});

test("terminating a case withdraws its brief the teacher has not confirmed", async ({
  page,
  context,
  undo,
}) => {
  const lc = await leadCase(undo);
  const brief = await seedBrief(lc);
  await terminable(undo, lc.kase.id);

  await signIn(context, lc.lead.email);
  await (await terminateDialog(page, lc.pseudonym)).click();
  await expect(page.getByRole("dialog", { name: "Terminate Case" })).toBeHidden();

  expect(await referralOf(lc.kase.id)).toMatchObject({
    status: "CLOSED",
    closureOutcome: "BRIEF_WITHDRAWN",
  });
  expect((await eventsOf(brief.id)).at(-1)).toMatchObject({
    type: "CLOSED",
    actorRole: "CLINICAL_LEAD",
    fromStatus: "BRIEF_SENT",
    toStatus: "CLOSED",
  });
});

test("a brief sent while the case is being terminated is withdrawn with it", async ({
  page,
  context,
  undo,
}) => {
  const lc = await leadCase(undo);
  await terminable(undo, lc.kase.id);
  await signIn(context, lc.lead.email);
  const terminate = await terminateDialog(page, lc.pseudonym);

  // The lead sends a brief: it holds the case, as sending does, until the brief is saved.
  let release = () => {};
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  let saved = () => {};
  const briefSaved = new Promise<void>((resolve) => {
    saved = resolve;
  });
  const sending = db.transaction(async (tx) => {
    await tx
      .select({ id: clinicalScreeningInfo.id })
      .from(clinicalScreeningInfo)
      .where(eq(clinicalScreeningInfo.id, lc.kase.id))
      .for("share");
    const brief = await seedBrief(lc, "URGENT", tx);
    saved();
    await held;
    return brief;
  });
  await briefSaved;

  // The termination starts meanwhile and waits for the case.
  await terminate.click();
  await expect
    .poll(async () => {
      const { rows } = await db.execute<{ waiting: number }>(
        sql`SELECT count(*)::int AS waiting FROM pg_stat_activity
            WHERE datname = current_database() AND wait_event_type = 'Lock'`,
      );
      return rows[0]?.waiting ?? 0;
    })
    .toBeGreaterThan(0);
  release();
  const brief = await sending;
  await expect(page.getByRole("dialog", { name: "Terminate Case" })).toBeHidden();

  expect(await referralOf(lc.kase.id)).toMatchObject({
    id: brief.id,
    status: "CLOSED",
    closureOutcome: "BRIEF_WITHDRAWN",
  });
});
