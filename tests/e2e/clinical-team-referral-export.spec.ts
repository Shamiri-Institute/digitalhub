import { readFile } from "node:fs/promises";

import { db } from "#/db/client";
import { teacherReferralEvent, teacherReferralFollowUp } from "#/db/schema";
import { expect, test } from "#/tests/fixtures";
import { required, signIn, signInWithEmail } from "#/tests/helpers";
import { getUrl } from "#/tests/pages/helpers";
import { pickUser } from "#/tests/platform-routes";
import { hoursAgo, seedReferral, teacherWithSchool } from "#/tests/teacher-referral-setup";

/** The rows of a CSV with no quoted cells, keyed by header. */
function rowsOf(csv: string): Record<string, string>[] {
  const [header, ...rows] = csv.replace(/^﻿/, "").trimEnd().split("\r\n");
  required(header, "the header");
  const keys = header.split(",");
  return rows.map((row) =>
    Object.fromEntries(row.split(",").map((cell, i): [string, string] => [keys[i] ?? "", cell])),
  );
}

test("the clinical team downloads one row per referral, with no student names", async ({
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
  const { amina, brian } = setup.students;
  const referral = await seedReferral(setup, amina.id, {
    status: "IN_CARE",
    facilityId: setup.facility.id,
    facilityContactPerson: "Nurse Grace",
    enteredFromPaper: true,
    appointmentAt: hoursAgo(50),
    submittedAt: hoursAgo(110),
    firstSeenAt: hoursAgo(50),
  });
  const event = (
    hours: number,
    values: Pick<typeof teacherReferralEvent.$inferInsert, "type" | "toStatus" | "payload">,
  ) => ({
    referralId: referral.id,
    actorRole: "CLINICAL_TEAM" as const,
    actorId: member.identifier ?? "",
    audience: "ALL" as const,
    occurredAt: hoursAgo(hours),
    ...values,
  });
  await db.insert(teacherReferralEvent).values([
    event(100, { type: "ACCEPTED", toStatus: "ACCEPTED" }),
    event(90, {
      type: "FACILITY_ASSIGNED",
      toStatus: "FACILITY_ASSIGNED",
      payload: { facilityId: setup.facility.id },
    }),
    event(80, { type: "APPOINTMENT_SET", toStatus: "APPOINTMENT_SET", payload: { kind: "SET" } }),
    event(78, {
      type: "APPOINTMENT_SET",
      toStatus: "APPOINTMENT_SET",
      payload: { kind: "CHANGED" },
    }),
    event(70, { type: "STAGE_UPDATED", toStatus: "DID_NOT_ATTEND" }),
    // The teacher asks for a rebooking: the team assigns another facility and books again, and
    // both are recorded as if they were the first.
    {
      ...event(68, { type: "REBOOK_REQUESTED", toStatus: "ACCEPTED" }),
      actorRole: "TEACHER",
      actorId: setup.teacherId,
    },
    event(65, {
      type: "FACILITY_ASSIGNED",
      toStatus: "FACILITY_ASSIGNED",
      payload: { facilityId: setup.counselling.id },
    }),
    event(60, { type: "APPOINTMENT_SET", toStatus: "APPOINTMENT_SET", payload: { kind: "SET" } }),
    // The paper form's date: earlier than the referral was typed in.
    {
      ...event(120, { type: "CREATED", toStatus: "SUBMITTED" }),
      actorRole: "TEACHER",
      actorId: setup.teacherId,
    },
    event(50, { type: "STAGE_UPDATED", toStatus: "SEEN" }),
    {
      ...event(40, { type: "SUPPORT_REQUESTED" }),
      actorRole: "TEACHER",
      actorId: setup.teacherId,
    },
  ]);
  const followUp = (date: string, rating: number) => ({
    referralId: referral.id,
    loggedByTeacherId: setup.teacherId,
    type: "DAY_30" as const,
    followUpDate: new Date(`${date}T00:00:00.000Z`),
    schoolAttendance: rating > 2 ? ("YES" as const) : ("NO" as const),
    studentRating: rating,
  });
  await db
    .insert(teacherReferralFollowUp)
    .values([followUp("2026-11-01", 2), followUp("2026-12-01", 4)]);
  // A brief the teacher has not confirmed: the clinical team does not see it.
  const brief = await seedReferral(setup, brian.id, { status: "BRIEF_SENT", submittedAt: null });

  await signInWithEmail(context, member.email);
  await page.goto(getUrl("/ct/referrals"));
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("link", { name: "Download CSV" }).click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/^referrals-\d{4}-\d{2}-\d{2}\.csv$/);
  const path = await download.path();
  required(path, "the downloaded file");
  const csv = await readFile(path, "utf8");

  for (const s of Object.values(setup.students)) expect(csv).not.toContain(s.name);
  // No free text: the teacher's concern and the contact the team typed stay out.
  expect(csv).not.toContain("Sits alone at lunch");
  expect(csv).not.toContain("Nurse Grace");
  expect(csv).not.toContain(brief.reference);
  const row = rowsOf(csv).find((r) => r.Reference === referral.reference);
  expect(row).toMatchObject({
    "Referral ID": referral.id,
    "Student ID": amina.id,
    School: expect.stringContaining("E2E Referral School"),
    "Started by": "Teacher",
    Urgency: "Urgent",
    Service: "Counselling",
    Consent: "Written (consent form)",
    SHA: "Registered",
    Facility: setup.facility.name,
    "Entered from paper": "Yes",
    "Reopened after care": "No",
    Status: "In care",
    "Deadline met": "Yes",
    "Days to first visit": "2.5",
    "Missed visits": "1",
    Rebooks: "1",
    "Facility changes": "1",
    "Went on their own": "No",
    "Support requests": "1",
    "Latest follow-up": "2026-12-01",
    "Latest follow-up: school attendance": "Yes",
    "Latest follow-up: student's rating": "4",
    Closed: "",
  });
  // Made on the paper form's date, before it was typed in.
  const created = new Date(`${row?.Created?.replace(" ", "T")}:00+03:00`);
  expect(Math.round((Date.now() - created.getTime()) / 3600_000)).toBe(120);
  for (const step of [
    "Created",
    "Sent to the clinical team",
    "Accepted",
    "Facility assigned",
    "Appointment set",
    "First seen",
  ]) {
    expect(row?.[step]).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/);
  }

  // Only from the referrals page, and only for the clinical team.
  const foreign = await page.request.get(getUrl("/api/referrals/export"), {
    headers: { "sec-fetch-site": "cross-site" },
  });
  expect(foreign.status()).toBe(403);
  await signIn(context, setup.email);
  const teacher = await page.request.get(getUrl("/api/referrals/export"), { maxRedirects: 0 });
  expect(teacher.status()).toBe(403);
  await context.clearCookies();
  const signedOut = await page.request.get(getUrl("/api/referrals/export"), { maxRedirects: 0 });
  expect(signedOut.status()).toBe(401);
});

test("the export shows the care since a reopen, and counts only real rebooks", async ({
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
  const { amina, brian } = setup.students;
  // Seen, given two follow-up visits, completed, then reopened by an emergency five hours ago.
  const reopened = await seedReferral(setup, amina.id, {
    urgency: "EMERGENCY",
    submittedAt: hoursAgo(5),
  });
  // Seen, given three follow-up visits, then missed one and was rebooked.
  const followed = await seedReferral(setup, brian.id, {
    status: "IN_CARE",
    facilityId: setup.facility.id,
    submittedAt: hoursAgo(100),
    firstSeenAt: hoursAgo(80),
  });
  const event = (
    referralId: string,
    hours: number,
    values: Pick<
      typeof teacherReferralEvent.$inferInsert,
      "type" | "toStatus" | "fromStatus" | "payload"
    >,
  ) => ({
    referralId,
    actorRole: "CLINICAL_TEAM" as const,
    actorId: member.identifier ?? "",
    audience: "ALL" as const,
    occurredAt: hoursAgo(hours),
    ...values,
  });
  const booked = {
    type: "APPOINTMENT_SET",
    toStatus: "APPOINTMENT_SET",
    payload: { kind: "SET" },
  } as const;
  await db.insert(teacherReferralEvent).values([
    event(reopened.id, 300, { type: "ACCEPTED", toStatus: "ACCEPTED" }),
    event(reopened.id, 290, {
      type: "FACILITY_ASSIGNED",
      toStatus: "FACILITY_ASSIGNED",
      payload: { facilityId: setup.facility.id },
    }),
    event(reopened.id, 280, booked),
    event(reopened.id, 270, { type: "STAGE_UPDATED", toStatus: "DID_NOT_ATTEND" }),
    event(reopened.id, 265, { ...booked, payload: { kind: "REBOOKED" } }),
    event(reopened.id, 260, { type: "STAGE_UPDATED", toStatus: "SEEN" }),
    event(reopened.id, 250, booked),
    event(reopened.id, 240, { type: "STAGE_UPDATED", toStatus: "CARE_COMPLETED" }),
    {
      ...event(reopened.id, 5, {
        type: "CONCERN_RAISED",
        fromStatus: "CARE_COMPLETED",
        toStatus: "SUBMITTED",
        payload: { concern: "He collapsed at home.", escalatedFrom: "URGENT" },
      }),
      actorRole: "TEACHER",
      actorId: setup.teacherId,
    },
    event(followed.id, 95, { type: "ACCEPTED", toStatus: "ACCEPTED" }),
    event(followed.id, 90, booked),
    event(followed.id, 80, { type: "STAGE_UPDATED", toStatus: "SEEN" }),
    event(followed.id, 60, booked),
    event(followed.id, 40, booked),
    event(followed.id, 20, booked),
    event(followed.id, 15, { type: "STAGE_UPDATED", toStatus: "DID_NOT_ATTEND" }),
    event(followed.id, 10, { ...booked, payload: { kind: "REBOOKED" } }),
  ]);
  await db.insert(teacherReferralFollowUp).values({
    referralId: reopened.id,
    loggedByTeacherId: setup.teacherId,
    type: "DAY_30",
    followUpDate: hoursAgo(200),
    schoolAttendance: "YES",
    studentRating: 4,
    createdAt: hoursAgo(200),
  });

  await signInWithEmail(context, member.email);
  await page.goto(getUrl("/ct/referrals"));
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("link", { name: "Download CSV" }).click(),
  ]);
  const path = await download.path();
  required(path, "the downloaded file");
  const rows = rowsOf(await readFile(path, "utf8"));

  expect(rows.find((r) => r.Reference === reopened.reference)).toMatchObject({
    "Reopened after care": "Yes",
    Urgency: "Emergency",
    Accepted: "",
    "Facility assigned": "",
    "Appointment set": "",
    "First seen": "",
    "Care completed": "",
    "Missed visits": "0",
    Rebooks: "0",
    "Facility changes": "0",
    "Latest follow-up": "",
  });
  expect(rows.find((r) => r.Reference === followed.reference)).toMatchObject({
    "Reopened after care": "No",
    "Missed visits": "1",
    Rebooks: "1",
  });
});
