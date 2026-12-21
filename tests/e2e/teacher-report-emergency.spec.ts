import { and, eq, ne } from "drizzle-orm";

import { db } from "#/db/client";
import { teacherReferral, teacherReferralEvent } from "#/db/schema";
import { expect, test } from "#/tests/fixtures";
import { required, signInWithEmail } from "#/tests/helpers";
import { getUrl, searchRows, waitForHydration } from "#/tests/pages/helpers";
import { pickUser } from "#/tests/platform-routes";
import { hoursAgo, seedReferral, teacherWithSchool } from "#/tests/teacher-referral-setup";

const HOUR = 3600_000;

async function openReferralsOf(studentId: string) {
  return db
    .select()
    .from(teacherReferral)
    .where(and(eq(teacherReferral.studentId, studentId), ne(teacherReferral.status, "CLOSED")));
}

async function eventsOf(referralId: string, type: "SUBMITTED" | "CONCERN_RAISED") {
  return db
    .select({
      fromStatus: teacherReferralEvent.fromStatus,
      toStatus: teacherReferralEvent.toStatus,
      payload: teacherReferralEvent.payload,
    })
    .from(teacherReferralEvent)
    .where(
      and(eq(teacherReferralEvent.referralId, referralId), eq(teacherReferralEvent.type, type)),
    );
}

test("a student going on their own has an emergency: the same referral goes to the clinical team", async ({
  page,
  context,
  undo,
}) => {
  const setup = await teacherWithSchool(undo);
  const referral = await seedReferral(setup, setup.students.amina.id, {
    status: "SELF_NAVIGATING",
    urgency: "ROUTINE",
    selfNavReason: "Family prefers their own doctor",
    submittedAt: null,
  });

  await signInWithEmail(context, setup.email);
  await page.goto(getUrl("/teacher/referrals/new"));
  const pickStudent = page.getByRole("button", { name: "Student", exact: true });
  await waitForHydration(pickStudent);
  await pickStudent.click();
  await page.getByPlaceholder("Name or admission number").fill(setup.students.amina.name);
  await page.getByRole("option", { name: new RegExp(setup.students.amina.name) }).click();
  await page.getByRole("link", { name: `Report an emergency on ${referral.reference}` }).click();

  await expect(page).toHaveURL(new RegExp(`/teacher/referrals/${referral.id}/escalate$`));
  const steps = page.getByRole("alert").filter({ hasText: "Emergency: act first, record after" });
  await expect(steps).toContainText(`${setup.facility.name}: +254 712 000999`);
  await expect(page.getByLabel(/In your own words/)).toHaveValue(
    "Sits alone at lunch since mid-term.",
  );
  await expect(page.getByLabel(/Emergency: Seen within the hour/)).toBeChecked();
  await expect(page.getByLabel(/Routine: Seen within 30 days/)).toBeDisabled();
  await expect(page.getByLabel(/prefers to go to a facility on their own/)).toHaveCount(0);
  await expect(page.getByLabel("I am entering this from a paper form.")).toHaveCount(0);
  await page.getByLabel("Talking about wanting to die").check();
  const send = page.getByRole("button", { name: "Send as an emergency" });
  await waitForHydration(send);
  await send.click();
  await expect(page).toHaveURL(new RegExp(`/teacher/referrals/${referral.id}$`));
  await expect(
    page.getByText("Emergency sent to the clinical team. Keep following the emergency steps."),
  ).toBeVisible();
  await expect(page.getByText("Something went wrong, please try again")).toHaveCount(0);
  await expect(page.getByRole("alert").filter({ hasText: "Emergency." })).toBeVisible();
  await expect(page.getByRole("region", { name: "Timeline" })).toContainText(
    "Emergency reported and sent to the clinical team",
  );

  const open = await openReferralsOf(setup.students.amina.id);
  expect(open.map((r) => r.id)).toEqual([referral.id]);
  const [row] = open;
  required(row?.submittedAt, "submitted_at");
  expect(row).toMatchObject({
    status: "SUBMITTED",
    urgency: "EMERGENCY",
    signs: ["WITHDRAWING", "WANTS_TO_DIE"],
    selfNavReason: null,
  });
  expect(Date.now() - row.submittedAt.getTime()).toBeLessThan(HOUR);
  expect(await eventsOf(referral.id, "SUBMITTED")).toEqual([
    {
      fromStatus: "SELF_NAVIGATING",
      toStatus: "SUBMITTED",
      payload: { escalatedFrom: "ROUTINE" },
    },
  ]);
});

test("an emergency while the clinical team waits on the school brings the deadline within the hour", async ({
  page,
  context,
  undo,
}) => {
  const setup = await teacherWithSchool(undo);
  const referral = await seedReferral(setup, setup.students.amina.id, {
    status: "INFO_NEEDED",
    infoRequest: "Please confirm the escort's phone number.",
    infoRequestedAt: hoursAgo(5),
    followUpDate: new Date(Date.UTC(2099, 0, 15)),
  });

  await signInWithEmail(context, setup.email);
  await page.goto(getUrl(`/teacher/referrals/${referral.id}`));
  await page.getByRole("link", { name: "Report an emergency" }).click();
  await expect(page.getByText("Please confirm the escort's phone number.")).toBeVisible();
  // Consent, assent and SHA status already recorded stay as recorded, and so does the follow-up.
  await expect(page.getByLabel("Written (consent form)")).toBeChecked();
  await expect(page.getByLabel("Written (consent form)")).toBeDisabled();
  await expect(page.getByLabel(/explained the referral to the student/)).toBeDisabled();
  await expect(page.getByLabel("Registered", { exact: true })).toBeDisabled();
  await expect(page.getByLabel("Follow-up date")).toHaveValue("2099-01-15");
  const send = page.getByRole("button", { name: "Send as an emergency" });
  await waitForHydration(send);
  await send.click();
  await expect(page).toHaveURL(new RegExp(`/teacher/referrals/${referral.id}$`));
  await expect(page.getByText("Paused while the clinical team waits")).toHaveCount(0);

  const [row] = await openReferralsOf(setup.students.amina.id);
  required(row?.submittedAt, "submitted_at");
  required(row.dueAt, "due_at");
  expect(row).toMatchObject({
    id: referral.id,
    status: "SUBMITTED",
    urgency: "EMERGENCY",
    infoRequest: null,
    infoRequestedAt: null,
    parentConsent: "WRITTEN",
    studentAssent: true,
    shaStatus: "REGISTERED",
    followUpDate: new Date(Date.UTC(2099, 0, 15)),
  });
  // Still sent when it was; the deadline it resumes is brought forward to within the hour.
  expect(row.submittedAt.getTime()).toBe(referral.submittedAt?.getTime());
  expect(row.dueAt.getTime() - Date.now()).toBeGreaterThan(0.9 * HOUR);
  expect(row.dueAt.getTime() - Date.now()).toBeLessThanOrEqual(HOUR);
});

test("an emergency on a referral the clinical team holds keeps its stage and reaches the team", async ({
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
  const referral = await seedReferral(setup, setup.students.amina.id, { status: "ACCEPTED" });

  await signInWithEmail(context, setup.email);
  await page.goto(getUrl(`/teacher/referrals/${referral.id}`));
  await page.getByRole("link", { name: "Report an emergency" }).click();
  await expect(page.getByText("Emergency: act first, record after")).toBeVisible();
  await expect(page.getByLabel(/In your own words/)).toHaveCount(0);
  const tell = page.getByRole("button", { name: "Tell the clinical team" });
  await waitForHydration(tell);
  await tell.click();
  await expect(page.getByText("Say what is happening now.")).toBeVisible();
  await page.getByLabel("What is happening now?").fill("She has taken pills. We are on the way.");
  await tell.click();
  await expect(page).toHaveURL(new RegExp(`/teacher/referrals/${referral.id}$`));
  await expect(page.getByRole("alert").filter({ hasText: "Emergency." })).toBeVisible();

  const [row] = await openReferralsOf(setup.students.amina.id);
  expect(row).toMatchObject({ id: referral.id, status: "ACCEPTED", urgency: "EMERGENCY" });
  // Sent 30 hours ago, not yet seen: the emergency's hour runs from now.
  required(row?.dueAt, "due_at");
  expect(row.submittedAt?.getTime()).toBe(referral.submittedAt?.getTime());
  expect(row.dueAt.getTime() - Date.now()).toBeGreaterThan(0.9 * HOUR);
  expect(row.dueAt.getTime() - Date.now()).toBeLessThanOrEqual(HOUR);
  expect(await eventsOf(referral.id, "CONCERN_RAISED")).toEqual([
    {
      fromStatus: null,
      toStatus: null,
      payload: { concern: "She has taken pills. We are on the way.", escalatedFrom: "URGENT" },
    },
  ]);
  await expect(page.getByRole("region", { name: "Timeline" })).toContainText(
    "The school reported an emergency: She has taken pills. We are on the way.",
  );

  await signInWithEmail(context, member.email);
  await page.goto(getUrl("/ct/referrals?tab=coordinating"));
  const queueRow = await searchRows(page, referral.reference);
  await expect(queueRow).toContainText("Emergency");
  await expect(queueRow).toContainText("Updated by the teacher");
});

test("an emergency after the first visit keeps the deadline that visit was measured against", async ({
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
  const referral = await seedReferral(setup, setup.students.brian.id, {
    status: "IN_CARE",
    facilityId: setup.facility.id,
    firstSeenAt: hoursAgo(20),
  });

  await signInWithEmail(context, setup.email);
  await page.goto(getUrl(`/teacher/referrals/${referral.id}`));
  await expect(page.getByText("Seen on time")).toBeVisible();
  await page.getByRole("link", { name: "Report an emergency" }).click();
  const tell = page.getByRole("button", { name: "Tell the clinical team" });
  await waitForHydration(tell);
  await page.getByLabel("What is happening now?").fill("He ran away from the clinic.");
  await tell.click();
  await expect(page).toHaveURL(new RegExp(`/teacher/referrals/${referral.id}$`));
  await expect(page.getByRole("alert").filter({ hasText: "Emergency." })).toBeVisible();

  const [row] = await openReferralsOf(setup.students.brian.id);
  expect(row).toMatchObject({ status: "IN_CARE", urgency: "EMERGENCY" });
  expect(row?.dueAt?.getTime()).toBe(referral.dueAt?.getTime());
  await expect(page.getByText("Seen on time")).toBeVisible();
  await expect(page.getByRole("alert").filter({ hasText: "Emergency." })).toBeVisible();

  // Already seen, so only the report keeps it among the clinical team's open emergencies.
  await signInWithEmail(context, member.email);
  await page.goto(getUrl("/ct/referrals"));
  await expect(page.getByRole("alert").filter({ hasText: /open emergenc/ })).toContainText(
    referral.reference,
  );
  await page.goto(getUrl(`/ct/referrals/${referral.id}`));
  const report = page.getByRole("alert").filter({ hasText: "The school reported an emergency" });
  await expect(report).toContainText("He ran away from the clinic.");
  // A note only the clinical team reads tells the school nothing: the emergency stays open.
  const addNote = page.getByRole("button", { name: "Add note" });
  await waitForHydration(addNote);
  await page.getByLabel("New coordination note").fill("Trying to reach the facility.");
  await addNote.click();
  await expect(page.getByText("Trying to reach the facility.")).toBeVisible();
  await page.reload();
  await expect(report).toBeVisible();
  await page.goto(getUrl("/ct/referrals"));
  await expect(page.getByRole("alert").filter({ hasText: /open emergenc/ })).toContainText(
    referral.reference,
  );
});

test("an emergency on a referral already past its deadline does not push the deadline back", async ({
  page,
  context,
  undo,
}) => {
  const setup = await teacherWithSchool(undo);
  const referral = await seedReferral(setup, setup.students.amina.id, {
    status: "ACCEPTED",
    urgency: "EMERGENCY",
    submittedAt: hoursAgo(3),
  });

  await signInWithEmail(context, setup.email);
  await page.goto(getUrl(`/teacher/referrals/${referral.id}/escalate`));
  const tell = page.getByRole("button", { name: "Tell the clinical team" });
  await waitForHydration(tell);
  await page.getByLabel("What is happening now?").fill("Still waiting for the facility.");
  await tell.click();
  await expect(page).toHaveURL(new RegExp(`/teacher/referrals/${referral.id}$`));
  await expect(page.getByRole("alert").filter({ hasText: "Emergency." })).toBeVisible();

  const [row] = await openReferralsOf(setup.students.amina.id);
  expect(row?.dueAt?.getTime()).toBe(referral.dueAt?.getTime());
  await expect(page.getByText("Past the deadline")).toBeVisible();
});

test("sending an emergency never undoes child protection", async ({ page, context, undo }) => {
  const setup = await teacherWithSchool(undo);
  const referral = await seedReferral(setup, setup.students.amina.id, {
    status: "SELF_NAVIGATING",
    submittedAt: null,
    abuseConcern: true,
    reportedToPrincipal: true,
    parentMayHarm: true,
    parentConsent: null,
  });

  await signInWithEmail(context, setup.email);
  await page.goto(getUrl(`/teacher/referrals/${referral.id}/escalate`));
  await expect(page.getByLabel("Parent may be the cause of harm")).toBeChecked();
  await expect(page.getByLabel("Written (consent form)")).toBeDisabled();
  await expect(page.getByLabel(/suspected or disclosed abuse/)).toBeChecked();
  await expect(page.getByLabel(/suspected or disclosed abuse/)).toBeDisabled();
  const send = page.getByRole("button", { name: "Send as an emergency" });
  await waitForHydration(send);
  await send.click();
  await expect(page).toHaveURL(new RegExp(`/teacher/referrals/${referral.id}$`));

  const [row] = await openReferralsOf(setup.students.amina.id);
  expect(row).toMatchObject({
    status: "SUBMITTED",
    parentConsent: "PARENT_MAY_HARM",
    parentMayHarm: true,
    abuseConcern: true,
    reportedToPrincipal: true,
  });
});

test("an emergency note still reaches the team after it asks a question or closes the referral", async ({
  page,
  context,
  undo,
}) => {
  const setup = await teacherWithSchool(undo);
  const referral = await seedReferral(setup, setup.students.amina.id, { status: "SUBMITTED" });

  await signInWithEmail(context, setup.email);
  await page.goto(getUrl(`/teacher/referrals/${referral.id}/escalate`));
  const tell = page.getByRole("button", { name: "Tell the clinical team" });
  await waitForHydration(tell);
  await page.getByLabel("What is happening now?").fill("She collapsed in class.");
  // The clinical team asks the school a question while the teacher writes.
  await db
    .update(teacherReferral)
    .set({ status: "INFO_NEEDED", infoRequest: "Who is the escort?", infoRequestedAt: new Date() })
    .where(eq(teacherReferral.id, referral.id));
  await tell.click();
  await expect(page).toHaveURL(new RegExp(`/teacher/referrals/${referral.id}$`));
  await expect(page.getByRole("alert").filter({ hasText: "Emergency." })).toBeVisible();
  // The team's question stays open for the school, and the clock stays stopped until the reply:
  // the emergency's hour counts from the question, and the reply adds the wait.
  const [row] = await openReferralsOf(setup.students.amina.id);
  required(row?.infoRequestedAt, "info_requested_at");
  expect(row).toMatchObject({
    status: "INFO_NEEDED",
    urgency: "EMERGENCY",
    infoRequest: "Who is the escort?",
  });
  expect(row.dueAt?.getTime()).toBe(row.infoRequestedAt.getTime() + HOUR);
  expect(await eventsOf(referral.id, "CONCERN_RAISED")).toEqual([
    {
      fromStatus: null,
      toStatus: null,
      payload: { concern: "She collapsed in class.", escalatedFrom: "URGENT" },
    },
  ]);

  // The clinical team closes another referral while the teacher writes.
  const other = await seedReferral(setup, setup.students.brian.id, { status: "SUBMITTED" });
  await page.goto(getUrl(`/teacher/referrals/${other.id}/escalate`));
  await waitForHydration(tell);
  await page.getByLabel("What is happening now?").fill("Now he cannot breathe.");
  await db
    .update(teacherReferral)
    .set({
      status: "CLOSED",
      closedAt: new Date(),
      closureOutcome: "FAMILY_DECLINED",
      infoRequest: null,
      infoRequestedAt: null,
    })
    .where(eq(teacherReferral.id, other.id));
  await tell.click();
  await expect(
    page.getByText("This referral has been closed. Start a new referral for the emergency."),
  ).toBeVisible();
  await expect(page.getByLabel("What is happening now?")).toHaveValue("Now he cannot breathe.");
});

test("an emergency on the full form reaches the team when the referral was sent meanwhile", async ({
  page,
  context,
  undo,
}) => {
  const setup = await teacherWithSchool(undo);
  const referral = await seedReferral(setup, setup.students.amina.id, {
    status: "CONSENT_PENDING",
    parentConsent: "NOT_YET",
    submittedAt: null,
  });

  await signInWithEmail(context, setup.email);
  await page.goto(getUrl(`/teacher/referrals/${referral.id}/escalate`));
  const send = page.getByRole("button", { name: "Send as an emergency" });
  await waitForHydration(send);
  await page.getByLabel(/In your own words/).fill("She says she wants to die.");
  await page.getByLabel(/suspected or disclosed abuse/).check();
  await page.getByLabel(/has been told today/).check();
  // A colleague records the parent's consent while the teacher writes.
  await db
    .update(teacherReferral)
    .set({ status: "SUBMITTED", parentConsent: "WRITTEN", submittedAt: hoursAgo(0.5) })
    .where(eq(teacherReferral.id, referral.id));
  await send.click();
  await expect(page).toHaveURL(new RegExp(`/teacher/referrals/${referral.id}$`));

  const [row] = await openReferralsOf(setup.students.amina.id);
  expect(row).toMatchObject({
    status: "SUBMITTED",
    urgency: "EMERGENCY",
    concernNote: "Sits alone at lunch since mid-term.",
    abuseConcern: true,
    reportedToPrincipal: true,
  });
  expect(await eventsOf(referral.id, "CONCERN_RAISED")).toEqual([
    {
      fromStatus: null,
      toStatus: null,
      payload: { concern: "She says she wants to die.", escalatedFrom: "URGENT" },
    },
  ]);
});

test("an emergency after care is completed reopens the referral for the clinical team as a new emergency", async ({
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
  const referral = await seedReferral(setup, setup.students.brian.id, {
    status: "CARE_COMPLETED",
    facilityId: setup.facility.id,
    firstSeenAt: hoursAgo(200),
    appointmentAt: hoursAgo(200),
    appointmentWith: "Nurse Grace",
    facilityHow: "Called and sent the referral form",
    facilityContactPerson: "Nurse Grace",
    feedbackNextStep: "Four sessions completed. No further visits needed.",
    followUpDate: new Date(Date.UTC(2026, 0, 5)),
    submittedAt: hoursAgo(240),
  });
  // The finished episode as the clinical team recorded it.
  const step = (
    type: "FACILITY_ASSIGNED" | "STAGE_UPDATED",
    hours: number,
    payload: Record<string, string>,
  ) => ({
    referralId: referral.id,
    actorRole: "CLINICAL_TEAM" as const,
    actorId: member.identifier ?? "",
    type,
    audience: "ALL" as const,
    occurredAt: hoursAgo(hours),
    toStatus:
      type === "STAGE_UPDATED" ? ("CARE_COMPLETED" as const) : ("FACILITY_ASSIGNED" as const),
    payload,
  });
  await db.insert(teacherReferralEvent).values([
    step("FACILITY_ASSIGNED", 230, {
      facilityId: setup.facility.id,
      facilityName: setup.facility.name,
      how: "Called and sent the referral form",
      contactPerson: "Nurse Grace",
    }),
    step("STAGE_UPDATED", 100, {
      nextStep: "Four sessions completed. No further visits needed.",
      schoolSupport: "Check in with him every two weeks.",
    }),
  ]);
  const episode = [
    "Care completed: Next step: Four sessions completed. No further visits needed. School support: Check in with him every two weeks",
    `Facility assigned: ${setup.facility.name}. How: Called and sent the referral form. Contact: Nurse Grace`,
  ];

  await signInWithEmail(context, setup.email);
  await page.goto(getUrl(`/teacher/referrals/${referral.id}`));
  await page.getByRole("link", { name: "Report an emergency" }).click();
  const tell = page.getByRole("button", { name: "Tell the clinical team" });
  await waitForHydration(tell);
  await page.getByLabel("What is happening now?").fill("He is talking about ending his life.");
  await tell.click();
  await expect(page).toHaveURL(new RegExp(`/teacher/referrals/${referral.id}$`));
  await expect(page.getByRole("alert").filter({ hasText: "Emergency." })).toBeVisible();
  await expect(page.getByRole("region", { name: "Timeline" })).toContainText(
    "The school reported an emergency and the referral went back to the clinical team: He is talking about ending his life.",
  );

  // Back with the clinical team as a new emergency: due within the hour, not yet seen, and with
  // the finished episode's coordination cleared.
  const [row] = await openReferralsOf(setup.students.brian.id);
  required(row?.dueAt, "due_at");
  required(row.followUpDate, "follow_up_date");
  expect(row).toMatchObject({
    id: referral.id,
    status: "SUBMITTED",
    urgency: "EMERGENCY",
    firstSeenAt: null,
    facilityId: null,
    facilityHow: null,
    facilityContactPerson: null,
    appointmentAt: null,
    appointmentWith: null,
    feedbackNextStep: null,
  });
  expect(row.followUpDate.getTime()).toBeGreaterThan(Date.now() - 24 * HOUR);
  // The finished episode stays readable on the timeline.
  for (const line of episode) {
    await expect(page.getByRole("region", { name: "Timeline" })).toContainText(line);
  }
  expect(row.dueAt.getTime() - Date.now()).toBeGreaterThan(0.9 * HOUR);
  expect(row.dueAt.getTime() - Date.now()).toBeLessThanOrEqual(HOUR);
  expect(await eventsOf(referral.id, "CONCERN_RAISED")).toEqual([
    {
      fromStatus: "CARE_COMPLETED",
      toStatus: "SUBMITTED",
      payload: { concern: "He is talking about ending his life.", escalatedFrom: "URGENT" },
    },
  ]);

  // The clinical team works it as any other emergency.
  await signInWithEmail(context, member.email);
  await page.goto(getUrl("/ct/referrals"));
  await expect(page.getByRole("alert").filter({ hasText: /open emergenc/ })).toContainText(
    referral.reference,
  );
  await expect(await searchRows(page, referral.reference)).toContainText("Emergency");
  await page.goto(getUrl(`/ct/referrals/${referral.id}`));
  for (const line of episode) {
    await expect(page.getByRole("region", { name: "Timeline" })).toContainText(line);
  }
  const accept = page.getByRole("button", { name: "Accept and start coordinating" });
  await waitForHydration(accept);
  await accept.click();
  // The team assigns a facility as for any new referral, the same one included.
  await page.getByRole("button", { name: "Assign a facility" }).click();
  const assign = page.getByRole("dialog", { name: "Assign a facility" });
  await assign.getByRole("combobox", { name: "Facility" }).click();
  await page.getByRole("option", { name: new RegExp(setup.facility.name) }).click();
  await assign.getByRole("button", { name: "Save facility" }).click();
  await expect(assign).toBeHidden();
  expect((await openReferralsOf(setup.students.brian.id))[0]).toMatchObject({
    status: "FACILITY_ASSIGNED",
    facilityId: setup.facility.id,
  });
});

test("the clinical team closes a reopened referral with how the earlier care ended", async ({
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
  // Care was completed, then the school reported an emergency and the referral reopened.
  const referral = await seedReferral(setup, setup.students.brian.id, {
    status: "SUBMITTED",
    urgency: "EMERGENCY",
    submittedAt: hoursAgo(0.5),
  });
  await db.insert(teacherReferralEvent).values({
    referralId: referral.id,
    actorRole: "TEACHER",
    actorId: setup.teacherId,
    type: "CONCERN_RAISED",
    audience: "ALL",
    fromStatus: "CARE_COMPLETED",
    toStatus: "SUBMITTED",
    payload: { concern: "He collapsed at home.", escalatedFrom: "URGENT" },
  });

  // The family moved him to a school far away before he could be seen again.
  await signInWithEmail(context, member.email);
  await page.goto(getUrl(`/ct/referrals/${referral.id}`));
  const close = page.getByRole("button", { name: "Close the referral" });
  await waitForHydration(close);
  await close.click();
  const closing = page.getByRole("dialog", { name: "Close the referral" });
  await expect(closing.getByRole("radio")).toHaveCount(4);
  await closing.getByLabel("Student left the school").check();
  await closing.getByRole("button", { name: "Close referral" }).click();
  await expect(closing).toBeHidden();
  expect((await openReferralsOf(setup.students.brian.id)).length).toBe(0);

  await signInWithEmail(context, setup.email);
  await page.goto(getUrl(`/teacher/referrals/${referral.id}`));
  // He was seen before the reopen: the page keeps his progress and does not say he never was.
  await expect(page.getByText("Closed without a new visit")).toBeVisible();
  await expect(page.getByText("Closed before a visit")).toHaveCount(0);
  await expect(page.getByRole("list", { name: "Progress" })).toBeVisible();
});

test("a reopened referral with a new visit ends through its stages and the school's follow-up", async ({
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
  // Reopened by an emergency, then seen again and care completed a second time.
  const referral = await seedReferral(setup, setup.students.brian.id, {
    status: "CARE_COMPLETED",
    urgency: "EMERGENCY",
    facilityId: setup.facility.id,
    submittedAt: hoursAgo(48),
    firstSeenAt: hoursAgo(47.5),
  });
  await db.insert(teacherReferralEvent).values({
    referralId: referral.id,
    actorRole: "TEACHER",
    actorId: setup.teacherId,
    type: "CONCERN_RAISED",
    audience: "ALL",
    occurredAt: hoursAgo(48),
    fromStatus: "CARE_COMPLETED",
    toStatus: "SUBMITTED",
    payload: { concern: "He collapsed at home.", escalatedFrom: "URGENT" },
  });

  await signInWithEmail(context, member.email);
  await page.goto(getUrl(`/ct/referrals/${referral.id}`));
  await expect(
    page.getByText("Care completed. The school follows up and closes the referral."),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Close the referral" })).toHaveCount(0);
});
