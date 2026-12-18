import { eq, inArray } from "drizzle-orm";

import { db } from "#/db/client";
import type { TeacherReferralStatus } from "#/db/enums";
import { school, student, teacher, teacherReferral, teacherReferralEvent } from "#/db/schema";
import { objectId } from "#/lib/crypto";
import { expect, test, type Undo } from "#/tests/fixtures";
import { required, signIn, uniqueSuffix } from "#/tests/helpers";
import { getUrl, waitForHydration } from "#/tests/pages/helpers";
import { pickUser } from "#/tests/platform-routes";

type Setup = { schoolId: string; schoolName: string; teacherId: string; studentIds: string[] };

/** A school in the hub, with three students and a teacher. */
async function schoolInHub(undo: Undo, hub: { id: string; implementerId: string }) {
  const suffix = uniqueSuffix();
  const setup: Setup = {
    schoolId: objectId("sch"),
    schoolName: `E2E Lead School ${suffix}`,
    teacherId: objectId("tch"),
    studentIds: [objectId("stu"), objectId("stu"), objectId("stu")],
  };
  undo(async () => {
    await db.delete(teacherReferral).where(eq(teacherReferral.schoolId, setup.schoolId));
    await db.delete(student).where(inArray(student.id, setup.studentIds));
    await db.delete(teacher).where(eq(teacher.id, setup.teacherId));
    await db.delete(school).where(eq(school.id, setup.schoolId));
  });
  await db.insert(school).values({
    id: setup.schoolId,
    visibleId: setup.schoolId,
    schoolName: setup.schoolName,
    hubId: hub.id,
  });
  await db.insert(student).values(
    setup.studentIds.map((id, i) => ({
      id,
      visibleId: id,
      schoolId: setup.schoolId,
      studentName: `E2E Lead Pupil ${i + 1} ${suffix}`,
      form: 2,
    })),
  );
  await db.insert(teacher).values({
    id: setup.teacherId,
    implementerId: hub.implementerId,
    schoolId: setup.schoolId,
    teacherName: `Teacher ${suffix}`,
    teacherEmail: `teacher.${suffix}@e2e.test`,
    confidentialityAcceptedAt: new Date(),
  });
  return setup;
}

async function referral(setup: Setup, student: number, status: TeacherReferralStatus) {
  const sent = status !== "CONSENT_PENDING";
  const [row] = await db
    .insert(teacherReferral)
    .values({
      origin: "TEACHER",
      schoolId: setup.schoolId,
      studentId: setup.studentIds[student] ?? "",
      urgency: "URGENT",
      service: "COUNSELLING",
      status,
      signs: ["WITHDRAWING"],
      parentConsent: sent ? "WRITTEN" : "NOT_YET",
      submittedAt: sent ? new Date() : null,
    })
    .returning({ id: teacherReferral.id, reference: teacherReferral.reference });
  required(row, "the referral");
  await db.insert(teacherReferralEvent).values({
    referralId: row.id,
    actorRole: "TEACHER",
    actorId: setup.teacherId,
    type: "CREATED",
    audience: "ALL",
    toStatus: sent ? "SUBMITTED" : "CONSENT_PENDING",
  });
  return row;
}

/** A brief the teacher has not sent, open or closed. */
async function brief(setup: Setup, student: number, closed: boolean) {
  const [row] = await db
    .insert(teacherReferral)
    .values({
      origin: "TEACHER",
      schoolId: setup.schoolId,
      studentId: setup.studentIds[student] ?? "",
      urgency: "URGENT",
      service: "COUNSELLING",
      status: closed ? "CLOSED" : "BRIEF_SENT",
      closedAt: closed ? new Date() : null,
      closureOutcome: closed ? "FAMILY_DECLINED" : null,
    })
    .returning({ id: teacherReferral.id, reference: teacherReferral.reference });
  required(row, "the brief");
  await db.insert(teacherReferralEvent).values({
    referralId: row.id,
    actorRole: "CLINICAL_LEAD",
    actorId: "e2e-clinical-lead",
    type: "CREATED",
    audience: "ALL",
    toStatus: "BRIEF_SENT",
  });
  return row;
}

async function askForSupport(setup: Setup, referralId: string, note: string) {
  await db.insert(teacherReferralEvent).values({
    referralId,
    actorRole: "TEACHER",
    actorId: setup.teacherId,
    type: "SUPPORT_REQUESTED",
    audience: "ALL",
    payload: { reason: "STUCK", note },
  });
}

async function clinicalLead() {
  const lead = await pickUser("CLINICAL_LEAD");
  const profile = await db.query.clinicalLead.findFirst({
    where: (cl, { eq }) => eq(cl.id, lead.identifier ?? ""),
    with: { assignedHub: { columns: { id: true, implementerId: true } } },
  });
  required(profile?.assignedHub, "the clinical lead's hub");
  return { email: lead.email, hub: profile.assignedHub };
}

test("a clinical lead follows every referral in their hub, read-only", async ({
  page,
  context,
  undo,
}) => {
  const lead = await clinicalLead();
  const setup = await schoolInHub(undo, lead.hub);
  const sent = await referral(setup, 0, "SUBMITTED");
  const consent = await referral(setup, 1, "CONSENT_PENDING");
  // Briefs the teacher has not sent are not in the queue, open or closed.
  await brief(setup, 2, false);
  await brief(setup, 0, true);

  await signIn(context, lead.email);
  await page.goto(getUrl(`/cl/referrals?tab=completed&school=${setup.schoolId}`));
  await expect(page.getByText("No referrals here")).toBeVisible();
  await page.goto(getUrl(`/cl/referrals?tab=all&school=${setup.schoolId}`));
  const references = page.getByRole("row").getByRole("link");
  await expect(references).toHaveText([sent.reference, consent.reference]);
  await expect(page.getByRole("row").filter({ hasText: sent.reference })).toContainText(
    setup.schoolName,
  );

  await references.first().click();
  await expect(page).toHaveURL(new RegExp(`/cl/referrals/${sent.id}$`));
  await expect(page.getByRole("heading", { name: sent.reference })).toBeVisible();
  await expect(page.getByText(/First visit due/)).toBeVisible();
  await expect(page.getByRole("region", { name: "Timeline" })).toContainText(
    "Sent to the clinical team",
  );
  for (const name of ["Accept and start coordinating", "Ask the school for information"]) {
    await expect(page.getByRole("button", { name })).toHaveCount(0);
  }
  await expect(page.getByLabel("New coordination note")).toHaveCount(0);
});

test("a clinical lead sees open support requests from the hub's teachers", async ({
  page,
  context,
  undo,
}) => {
  const lead = await clinicalLead();
  const setup = await schoolInHub(undo, lead.hub);
  const open = await referral(setup, 0, "SUBMITTED");
  const closed = await referral(setup, 1, "SUBMITTED");
  await askForSupport(setup, open.id, "Two calls to the clinical team, no reply.");
  await askForSupport(setup, closed.id, "Already sorted.");
  await db
    .update(teacherReferral)
    .set({ status: "CLOSED", closedAt: new Date(), closureOutcome: "FAMILY_DECLINED" })
    .where(eq(teacherReferral.id, closed.id));

  await signIn(context, lead.email);
  await page.goto(getUrl(`/cl/referrals?school=${setup.schoolId}`));
  await page.getByRole("link", { name: /^Support requests\s*1$/ }).click();
  await expect(page).toHaveURL(/tab=support/);
  await expect(page.getByRole("row").getByRole("link")).toHaveText([open.reference]);
  const row = page.getByRole("row").filter({ hasText: open.reference });
  await expect(row).toContainText(
    "The referral is stuck after two attempts with the clinical team",
  );
  await expect(row).toContainText("Two calls to the clinical team, no reply.");
  await expect(row).toContainText(setup.schoolName);
});

test("the clinical team's actions refuse a clinical lead", async ({ page, context, undo }) => {
  const member = await pickUser("CLINICAL_TEAM");
  const profile = await db.query.clinicalTeam.findFirst({
    where: (ct, { eq }) => eq(ct.id, member.identifier ?? ""),
    with: { assignedHub: { columns: { id: true, implementerId: true } } },
  });
  required(profile?.assignedHub, "the clinical team member's hub");
  const setup = await schoolInHub(undo, profile.assignedHub);
  const sent = await referral(setup, 0, "SUBMITTED");

  // The clinical team's own Accept request, caught before it reaches the server.
  await signIn(context, member.email);
  const caught = new Promise<{ url: string; headers: Record<string, string>; body: string }>(
    (resolve) => {
      void page.route("**/ct/referrals/**", async (route) => {
        const request = route.request();
        // The notification bell's unread count is a server action too, posted with no arguments.
        if (
          request.method() !== "POST" ||
          !request.headers()["next-action"] ||
          request.postData() === "[]"
        ) {
          return route.fallback();
        }
        const { cookie: _cookie, "content-length": _length, ...headers } = request.headers();
        resolve({ url: request.url(), headers, body: request.postData() ?? "" });
        await route.abort();
      });
    },
  );
  await page.goto(getUrl(`/ct/referrals/${sent.id}`));
  const accept = page.getByRole("button", { name: "Accept and start coordinating" });
  await waitForHydration(accept);
  await accept.click();
  const action = await caught;

  // The same request, sent as the clinical lead.
  await signIn(context, (await clinicalLead()).email);
  const response = await context.request.post(action.url, {
    headers: action.headers,
    data: action.body,
  });
  // The action's role check sends anyone else back to their own home before it writes anything.
  expect(response.headers()["x-action-redirect"]).toBe("/cl;push");
  const [after] = await db
    .select({ status: teacherReferral.status })
    .from(teacherReferral)
    .where(eq(teacherReferral.id, sent.id));
  expect(after?.status).toBe("SUBMITTED");
});
