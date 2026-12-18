import type { BrowserContext, Page } from "@playwright/test";
import { asc, desc, eq, inArray } from "drizzle-orm";

import { db } from "#/db/client";
import type { ReferralUrgency, TeacherReferralStatus } from "#/db/enums";
import {
  referralFacility,
  school,
  student,
  teacher,
  teacherReferral,
  teacherReferralEvent,
  teacherReferralFollowUp,
} from "#/db/schema";
import { objectId } from "#/lib/crypto";
import { expect, test, type Undo } from "#/tests/fixtures";
import { required, signInWithEmail, uniqueSuffix } from "#/tests/helpers";
import { getUrl, searchRows, waitForHydration } from "#/tests/pages/helpers";
import { pickUser } from "#/tests/platform-routes";

type Setup = {
  email: string;
  schoolId: string;
  schoolName: string;
  facilityName: string;
  contactName: string;
  teacherId: string;
  studentIds: string[];
};

/** A school in the seeded clinical team member's hub, with two students, a teacher and a facility. */
async function schoolInClinicalTeamHub(undo: Undo): Promise<Setup> {
  const member = await pickUser("CLINICAL_TEAM");
  const profile = await db.query.clinicalTeam.findFirst({
    where: (ct, { eq }) => eq(ct.id, member.identifier ?? ""),
    with: { assignedHub: { columns: { id: true, implementerId: true } } },
  });
  required(profile?.assignedHub, "the clinical team member's hub");
  const hub = profile.assignedHub;
  const suffix = uniqueSuffix();
  const schoolId = objectId("sch");
  const studentIds = [objectId("stu"), objectId("stu")];
  const teacherId = objectId("tch");
  const facilityId = objectId("fac");
  const setup = {
    email: member.email,
    schoolId,
    schoolName: `E2E Referral School ${suffix}`,
    facilityName: `E2E Referral Clinic ${suffix}`,
    contactName: `Nurse Wanjiku ${suffix}`,
    teacherId,
    studentIds,
  };

  undo(async () => {
    await db.delete(teacherReferral).where(eq(teacherReferral.schoolId, schoolId));
    await db.delete(student).where(inArray(student.id, studentIds));
    await db.delete(teacher).where(eq(teacher.id, teacherId));
    await db.delete(referralFacility).where(eq(referralFacility.id, facilityId));
    await db.delete(school).where(eq(school.id, schoolId));
  });
  await db.insert(school).values({
    id: schoolId,
    visibleId: schoolId,
    schoolName: setup.schoolName,
    hubId: hub.id,
  });
  await db.insert(student).values(
    studentIds.map((id, i) => ({
      id,
      visibleId: id,
      schoolId,
      studentName: `E2E Pupil ${i + 1} ${suffix}`,
      admissionNumber: `R${i + 1}`,
      form: 3,
    })),
  );
  await db.insert(teacher).values({
    id: teacherId,
    implementerId: hub.implementerId,
    schoolId,
    teacherName: `Teacher ${suffix}`,
    teacherEmail: `teacher.${suffix}@e2e.test`,
    cellNumber: "0712000555",
    confidentialityAcceptedAt: new Date(),
  });
  await db.insert(referralFacility).values({
    id: facilityId,
    hubId: hub.id,
    name: setup.facilityName,
    ownership: "PUBLIC",
    services: ["COUNSELLING"],
    mentalHealthContactName: setup.contactName,
    mentalHealthContactPhone: "0712000444",
  });
  return setup;
}

/** A referral the teacher has sent to the clinical team. */
async function sendReferral(
  setup: Setup,
  values: {
    student?: number;
    urgency?: ReferralUrgency;
    status?: TeacherReferralStatus;
    submittedAt?: Date;
  } = {},
) {
  const submittedAt = values.submittedAt ?? new Date();
  const [row] = await db
    .insert(teacherReferral)
    .values({
      origin: "TEACHER",
      schoolId: setup.schoolId,
      studentId: setup.studentIds[values.student ?? 0] ?? "",
      urgency: values.urgency ?? "URGENT",
      service: "COUNSELLING",
      status: values.status ?? "SUBMITTED",
      signs: ["WITHDRAWING", "HOPELESSNESS"],
      concernNote: "Sits alone since mid-term.",
      parentConsent: "WRITTEN",
      shaStatus: "REGISTERED",
      submittedAt,
    })
    .returning({ id: teacherReferral.id, reference: teacherReferral.reference });
  required(row, "the referral");
  await db.insert(teacherReferralEvent).values({
    referralId: row.id,
    occurredAt: submittedAt,
    actorRole: "TEACHER",
    actorId: setup.teacherId,
    type: "CREATED",
    audience: "ALL",
    toStatus: "SUBMITTED",
  });
  return row;
}

/** A referral the clinical team was never sent: waiting on consent, or going on its own. */
async function unsentReferral(setup: Setup, status: "CONSENT_PENDING" | "SELF_NAVIGATING") {
  const [row] = await db
    .insert(teacherReferral)
    .values({
      origin: "TEACHER",
      schoolId: setup.schoolId,
      studentId: setup.studentIds[1] ?? "",
      urgency: "URGENT",
      service: "COUNSELLING",
      status,
      signs: ["WITHDRAWING"],
      parentConsent: status === "CONSENT_PENDING" ? "NOT_YET" : "WRITTEN",
      followUpDate: new Date(),
    })
    .returning({ id: teacherReferral.id, reference: teacherReferral.reference });
  required(row, "the referral");
  await db.insert(teacherReferralEvent).values({
    referralId: row.id,
    actorRole: "TEACHER",
    actorId: setup.teacherId,
    type: status === "SELF_NAVIGATING" ? "SELF_NAVIGATION" : "CREATED",
    audience: "ALL",
    toStatus: status,
  });
  return row;
}

async function openQueue(page: Page, context: BrowserContext, setup: Setup) {
  await signInWithEmail(context, setup.email);
  await page.goto(getUrl("/ct/referrals"));
}

async function openReferral(page: Page, context: BrowserContext, setup: Setup, id: string) {
  await signInWithEmail(context, setup.email);
  await page.goto(getUrl(`/ct/referrals/${id}`));
  await waitForHydration(page.getByRole("button").first());
}

function dialog(page: Page, name: string) {
  return page.getByRole("dialog", { name });
}

test("the clinical team works a referral from new to care completed", async ({
  page,
  context,
  undo,
}) => {
  const setup = await schoolInClinicalTeamHub(undo);
  const referral = await sendReferral(setup);

  await openQueue(page, context, setup);
  const row = await searchRows(page, referral.reference);
  await expect(row).toContainText("E2E Pupil 1");
  await expect(row).toContainText(setup.schoolName);
  await row.getByRole("link", { name: referral.reference }).click();
  await expect(page.getByRole("heading", { name: referral.reference })).toBeVisible();
  await expect(page.getByText(`Facilities in`)).toBeVisible();
  await expect(page.getByText(`${setup.contactName}: +254 712 000444`)).toBeVisible();

  await page.getByRole("button", { name: "Accept and start coordinating" }).click();
  await expect(page.getByText(`Accepted ${referral.reference}`).first()).toBeVisible();

  await page.getByRole("button", { name: "Assign a facility" }).click();
  const assign = dialog(page, "Assign a facility");
  await assign.getByRole("combobox", { name: "Facility" }).click();
  await page.getByRole("option", { name: setup.facilityName }).click();
  await expect(assign.getByLabel("Who you spoke to at the facility")).toHaveValue(
    setup.contactName,
  );
  await assign.getByRole("button", { name: "Save facility" }).click();
  await expect(assign).toBeHidden();

  await page.getByRole("button", { name: "Record the appointment" }).click();
  const appointment = dialog(page, "Record the appointment");
  await appointment.getByLabel("Date and time").fill("2026-12-30T10:00");
  await appointment.getByLabel("Clinician or desk").fill("Dr Otieno");
  await appointment.getByRole("button", { name: "Save appointment" }).click();
  await expect(appointment).toBeHidden();

  await page.getByRole("button", { name: "Update the stage" }).click();
  let stage = dialog(page, "Update the stage");
  await stage.getByLabel("Seen: first visit done").check();
  await stage.getByRole("button", { name: "Save stage" }).click();
  await expect(stage).toBeHidden();
  await expect(page.getByRole("button", { name: "Book the next visit" })).toBeVisible();

  await page.getByRole("button", { name: "Update the stage" }).click();
  stage = dialog(page, "Update the stage");
  await stage.getByLabel("Care completed").check();
  await stage.getByRole("button", { name: "Save stage" }).click();
  await expect(stage.getByText("Write the next step for the school.")).toBeVisible();
  await stage
    .getByLabel(/Next step for the school/)
    .fill("Four sessions completed. No further visits needed.");
  await stage.getByLabel("Support the school can give").fill("Check in every two weeks");
  await stage.getByRole("button", { name: "Save stage" }).click();
  await expect(stage).toBeHidden();
  await expect(
    page.getByText("Care completed. The school follows up and closes the referral."),
  ).toBeVisible();

  await page.getByLabel("New coordination note").fill("Called the facility; spoke to the nurse.");
  await page.getByRole("button", { name: "Add note" }).click();
  await expect(page.getByText("Saved the note").first()).toBeVisible();
  await expect(page.getByLabel("New coordination note")).toHaveValue("");
  await expect(
    page.getByRole("listitem").filter({ hasText: "Called the facility; spoke to the nurse." }),
  ).toBeVisible();

  const [saved] = await db
    .select()
    .from(teacherReferral)
    .where(eq(teacherReferral.id, referral.id));
  expect(saved).toMatchObject({
    status: "CARE_COMPLETED",
    facilityContactPerson: setup.contactName,
    facilityHow: "Called and sent the referral form",
    appointmentWith: "Dr Otieno",
    feedbackNextStep: "Four sessions completed. No further visits needed.",
    feedbackSchoolSupport: "Check in every two weeks",
  });
  expect(saved?.firstSeenAt).not.toBeNull();
  const events = await db
    .select({
      type: teacherReferralEvent.type,
      actorRole: teacherReferralEvent.actorRole,
      audience: teacherReferralEvent.audience,
      toStatus: teacherReferralEvent.toStatus,
    })
    .from(teacherReferralEvent)
    .where(eq(teacherReferralEvent.referralId, referral.id))
    .orderBy(asc(teacherReferralEvent.occurredAt), asc(teacherReferralEvent.createdAt));
  expect(events).toEqual([
    { type: "CREATED", actorRole: "TEACHER", audience: "ALL", toStatus: "SUBMITTED" },
    { type: "ACCEPTED", actorRole: "CLINICAL_TEAM", audience: "ALL", toStatus: "ACCEPTED" },
    {
      type: "FACILITY_ASSIGNED",
      actorRole: "CLINICAL_TEAM",
      audience: "ALL",
      toStatus: "FACILITY_ASSIGNED",
    },
    {
      type: "APPOINTMENT_SET",
      actorRole: "CLINICAL_TEAM",
      audience: "ALL",
      toStatus: "APPOINTMENT_SET",
    },
    { type: "STAGE_UPDATED", actorRole: "CLINICAL_TEAM", audience: "ALL", toStatus: "SEEN" },
    {
      type: "STAGE_UPDATED",
      actorRole: "CLINICAL_TEAM",
      audience: "ALL",
      toStatus: "CARE_COMPLETED",
    },
    { type: "NOTE_ADDED", actorRole: "CLINICAL_TEAM", audience: "CLINICAL", toStatus: null },
  ]);
});

// The teacher's reply, and the flag it raises in this queue, are tested with the teacher's
// actions in teacher-referral-follow-through.spec.ts.
test("asking the school pauses the deadline", async ({ page, context, undo }) => {
  const setup = await schoolInClinicalTeamHub(undo);
  const referral = await sendReferral(setup);

  await openReferral(page, context, setup, referral.id);
  await page.getByRole("button", { name: "Ask the school for information" }).click();
  const ask = dialog(page, "Ask the school for information");
  await ask.getByLabel("What do you need?").fill("Please confirm the escort's phone number.");
  await ask.getByRole("button", { name: "Send to the school" }).click();
  await expect(ask).toBeHidden();
  await expect(page.getByText("Waiting for the school to reply.")).toBeVisible();
  await expect(page.getByText("The clock is paused while the school replies.")).toBeVisible();
  const [waiting] = await db
    .select({ infoRequestedAt: teacherReferral.infoRequestedAt })
    .from(teacherReferral)
    .where(eq(teacherReferral.id, referral.id));
  expect(waiting?.infoRequestedAt).not.toBeNull();
});

test("the clinical team sees the school's follow-ups", async ({ page, context, undo }) => {
  const setup = await schoolInClinicalTeamHub(undo);
  const referral = await sendReferral(setup);
  await db.insert(teacherReferralFollowUp).values({
    referralId: referral.id,
    loggedByTeacherId: setup.teacherId,
    type: "DAY_30",
    followUpDate: new Date("2026-03-12T00:00:00.000Z"),
    stillInCare: false,
    schoolAttendance: "NO",
    studentRating: 1,
    note: "Missing class most days.",
    concernRaised: true,
  });

  await openReferral(page, context, setup, referral.id);
  const followUps = page.getByRole("region", { name: "Follow-ups from the school" });
  await expect(followUps).toContainText("30-day review · 12 Mar 2026");
  await expect(followUps).toContainText("Concern raised");
  await expect(followUps).toContainText(
    "In care: No · Attending school: No · Student's rating: 1 of 5",
  );
  await expect(followUps).toContainText("Missing class most days.");
});

test("the queue sorts, counts, filters and calls out open emergencies", async ({
  page,
  context,
  undo,
}) => {
  const setup = await schoolInClinicalTeamHub(undo);
  const routine = await sendReferral(setup, { urgency: "ROUTINE" });
  const emergency = await sendReferral(setup, {
    student: 1,
    urgency: "EMERGENCY",
    submittedAt: new Date(Date.now() - 3 * 3600_000),
  });
  // Closed before a first visit, long past its deadline: no deadline and no count.
  const declined = await sendReferral(setup, {
    submittedAt: new Date(Date.now() - 10 * 24 * 3600_000),
  });
  await db
    .update(teacherReferral)
    .set({ status: "CLOSED", closedAt: new Date(), closureOutcome: "FAMILY_DECLINED" })
    .where(eq(teacherReferral.id, declined.id));

  await openQueue(page, context, setup);
  const banner = page.getByRole("alert").filter({ hasText: /open emergenc/ });
  await expect(banner.getByRole("link", { name: emergency.reference })).toBeVisible();
  await expect(banner).toContainText(setup.schoolName);

  const filter = page.getByRole("combobox", { name: "School" });
  await waitForHydration(filter);
  await filter.click();
  await page.getByRole("option", { name: setup.schoolName }).click();
  await expect(page).toHaveURL(new RegExp(`school=${setup.schoolId}`));
  const references = page.getByRole("row").getByRole("link");
  await expect(references).toHaveText([emergency.reference, routine.reference]);
  await expect(page.getByRole("row").filter({ hasText: emergency.reference })).toContainText(
    "Past the deadline",
  );
  const stats = page.locator("dl").first();
  await expect(stats).toContainText("New2");
  await expect(stats).toContainText("Past the deadline1");

  await page.getByRole("link", { name: /^Completed/ }).click();
  await expect(page).toHaveURL(/tab=completed/);
  await expect(page.getByRole("row").getByRole("link")).toHaveText([declined.reference]);
  const deadline = page.getByRole("row").filter({ hasText: declined.reference }).getByRole("cell");
  await expect(deadline.nth(5)).toHaveText("");
});

test("the clinical team sees referrals waiting on consent or going on their own, apart, and can close them", async ({
  page,
  context,
  undo,
}) => {
  const setup = await schoolInClinicalTeamHub(undo);
  const sent = await sendReferral(setup);
  const consent = await unsentReferral(setup, "CONSENT_PENDING");
  const alone = await unsentReferral(setup, "SELF_NAVIGATING");

  await signInWithEmail(context, setup.email);
  await page.goto(getUrl(`/ct/referrals?school=${setup.schoolId}`));
  const references = page.getByRole("row").getByRole("link");
  await expect(references).toHaveText([sent.reference]);
  const stats = page.locator("dl").first();
  await expect(stats).toContainText("New1");
  await expect(stats).toContainText("Open emergencies, or urgent not yet seen1");
  await expect(stats).toContainText("Past the deadline0");

  await page.getByRole("link", { name: /^Waiting for consent\s*1$/ }).click();
  await expect(page).toHaveURL(/tab=consent/);
  await expect(references).toHaveText([consent.reference]);
  await page.getByRole("link", { name: /^All/ }).click();
  await expect(references).toHaveText([sent.reference, consent.reference]);
  await page.getByRole("link", { name: "Going on their own" }).click();
  await expect(page).toHaveURL(/tab=selfNavigating/);
  await expect(references).toHaveText([alone.reference]);
  await expect(
    page.getByRole("row").filter({ hasText: alone.reference }).getByRole("cell").nth(5),
  ).toHaveText("");

  await references.first().click();
  await expect(
    page.getByText("The student is going to a facility on their own with the referral slip."),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Accept and start coordinating" })).toHaveCount(0);
  await expect(page.getByLabel("New coordination note")).toHaveCount(0);
  await waitForHydration(page.getByRole("button", { name: "Close the referral" }));
  await page.getByRole("button", { name: "Close the referral" }).click();
  let close = dialog(page, "Close the referral");
  await close.getByLabel("Seen, went on their own").check();
  await close.getByRole("button", { name: "Close referral" }).click();
  await expect(close).toBeHidden();
  await expect(page.getByText("Closed: Seen, went on their own.")).toBeVisible();

  await openReferral(page, context, setup, consent.id);
  await expect(
    page.getByText(
      "Waiting for the parent's consent. The school sends the referral once it is in.",
    ),
  ).toBeVisible();
  await page.getByRole("button", { name: "Close the referral" }).click();
  close = dialog(page, "Close the referral");
  await expect(close.getByRole("radio")).toHaveCount(2);
  await close.getByLabel("Family declined").check();
  await close.getByRole("button", { name: "Close referral" }).click();
  await expect(close).toBeHidden();
  await expect(page.getByText("Closed: Family declined.")).toBeVisible();

  await page.goto(getUrl(`/ct/referrals?tab=completed&school=${setup.schoolId}`));
  await expect(references).toHaveText([consent.reference]);
  await page.goto(getUrl(`/ct/referrals?tab=selfNavigating&school=${setup.schoolId}`));
  await expect(references).toHaveText([alone.reference]);

  const closed = await db
    .select({
      status: teacherReferral.status,
      outcome: teacherReferral.closureOutcome,
      followUpDate: teacherReferral.followUpDate,
    })
    .from(teacherReferral)
    .where(inArray(teacherReferral.id, [consent.id, alone.id]))
    .orderBy(asc(teacherReferral.reference));
  expect(closed).toEqual([
    { status: "CLOSED", outcome: "FAMILY_DECLINED", followUpDate: null },
    { status: "CLOSED", outcome: "SEEN_SELF_NAVIGATING", followUpDate: null },
  ]);
  const [event] = await db
    .select({
      actorRole: teacherReferralEvent.actorRole,
      fromStatus: teacherReferralEvent.fromStatus,
      toStatus: teacherReferralEvent.toStatus,
    })
    .from(teacherReferralEvent)
    .where(eq(teacherReferralEvent.referralId, consent.id))
    .orderBy(desc(teacherReferralEvent.createdAt))
    .limit(1);
  expect(event).toEqual({
    actorRole: "CLINICAL_TEAM",
    fromStatus: "CONSENT_PENDING",
    toStatus: "CLOSED",
  });
});

test("a clinical lead cannot open the clinical team's referral queue", async ({
  page,
  context,
}) => {
  const lead = await pickUser("CLINICAL_LEAD");
  await signInWithEmail(context, lead.email);
  const response = await page.goto(getUrl("/ct/referrals"));
  await expect(page.getByRole("heading", { name: "Referrals" })).toHaveCount(0);
  expect(response?.status()).not.toBe(500);
});
