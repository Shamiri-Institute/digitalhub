import { eq, inArray, sql } from "drizzle-orm";

import { db } from "#/db/client";
import { ImplementerRole } from "#/db/enums";
import { implementerMember, school, teacher, user } from "#/db/schema";
import { addImplementerMember } from "#/lib/actions/admin/members";
import { objectId } from "#/lib/crypto";
import { expect, test, type Undo } from "#/tests/fixtures";
import { required, signInAs, signInWithEmail, uniqueSuffix } from "#/tests/helpers";
import { getUrl } from "#/tests/pages/helpers";

const CONFIDENTIALITY_STATEMENT =
  "I will keep student information confidential and use this platform only for my school's referral role.";

/**
 * A school made for one test in a hub of the default project, removed with its teacher in `undo`.
 * Seeded schools are not used: other specs create and delete schools in parallel, and a teacher
 * would block their delete.
 */
async function createSchool(undo: Undo) {
  const {
    rows: [hubRow],
  } = await db.execute<{ hubId: string; implementerId: string }>(sql`
    select h.id as "hubId", h.implementer_id as "implementerId"
    from hubs h
    join projects p on p.id = h.project_id and p.is_default
    order by h.id
    limit 1`);
  required(hubRow, "a hub of the default project");
  const id = objectId("sch");
  const schoolName = `E2E Teacher Access School ${uniqueSuffix()}`;
  await db.insert(school).values({ id, visibleId: id, schoolName, hubId: hubRow.hubId });
  undo(async () => {
    const teachers = await db
      .select({ id: teacher.id, email: teacher.teacherEmail })
      .from(teacher)
      .where(eq(teacher.schoolId, id));
    await db.transaction(async (tx) => {
      if (teachers.length > 0) {
        const ids = teachers.map((row) => row.id);
        await tx.delete(implementerMember).where(inArray(implementerMember.identifier, ids));
        await tx.delete(teacher).where(inArray(teacher.id, ids));
        await tx.delete(user).where(
          inArray(
            user.email,
            teachers.map((row) => row.email),
          ),
        );
      }
      await tx.delete(school).where(eq(school.id, id));
    });
  });
  return { id, schoolName, implementerId: hubRow.implementerId };
}

async function addTeacher(undo: Undo, archivedAt: Date | null = null) {
  const created = await createSchool(undo);
  const email = `teacher-${uniqueSuffix()}@test.com`;
  const teacherId = objectId("tch");
  await db.transaction(async (tx) => {
    await tx.insert(teacher).values({
      id: teacherId,
      implementerId: created.implementerId,
      schoolId: created.id,
      teacherName: "Test Teacher",
      teacherEmail: email,
      archivedAt,
    });
    await addImplementerMember(tx, {
      implementerId: created.implementerId,
      email,
      name: "Test Teacher",
      role: ImplementerRole.TEACHER,
      identifier: teacherId,
    });
  });
  return { teacherId, email, schoolId: created.id, schoolName: created.schoolName };
}

test("a teacher accepts the confidentiality statement once, then sees their school", async ({
  page,
  context,
  undo,
}) => {
  const added = await addTeacher(undo);
  await signInWithEmail(context, added.email);

  await page.goto(getUrl("/"));
  await expect(page).toHaveURL(getUrl("/teacher"));
  await expect(page.getByText(CONFIDENTIALITY_STATEMENT)).toBeVisible();
  await page.goto(getUrl("/teacher/referrals"));
  await expect(page.getByText(CONFIDENTIALITY_STATEMENT)).toBeVisible();
  await expect(page.getByRole("heading", { name: "My referrals" })).toHaveCount(0);

  await page.goto(getUrl("/teacher"));
  await page.getByRole("button", { name: "Accept" }).click();
  await expect(page.getByRole("heading", { name: "Home" })).toBeVisible();
  await expect(page.getByText(`You refer students at ${added.schoolName}.`)).toBeVisible();
  await expect(page.getByText(CONFIDENTIALITY_STATEMENT)).toHaveCount(0);
  const nav = page.getByRole("navigation", { name: "Main" });
  await expect(nav.getByRole("link", { name: "Home" })).toHaveAttribute("aria-current", "page");
  await expect(nav.getByRole("link", { name: "My referrals" })).not.toHaveAttribute("aria-current");

  const [row] = await db
    .select({ acceptedAt: teacher.confidentialityAcceptedAt })
    .from(teacher)
    .where(eq(teacher.id, added.teacherId));
  expect(row?.acceptedAt).toBeInstanceOf(Date);

  await page.goto(getUrl("/teacher/referrals"));
  await expect(page.getByRole("heading", { name: "My referrals" })).toBeVisible();
});

test("a teacher who opens a clinical lead page lands on the teacher home", async ({
  page,
  context,
}) => {
  await signInAs(context, "TEACHER");
  await page.goto(getUrl("/cl/clinical"));
  await expect(page).toHaveURL(getUrl("/teacher"));
});

test("a clinical lead who opens a teacher page lands on their own home", async ({
  page,
  context,
}) => {
  await signInAs(context, "CLINICAL_LEAD");
  await page.goto(getUrl("/teacher"));
  await expect(page).toHaveURL(getUrl("/cl/clinical"));
});

test("an archived teacher has no active membership and is signed out", async ({
  page,
  context,
  undo,
}) => {
  const added = await addTeacher(undo, new Date());
  await signInWithEmail(context, added.email);
  await page.goto(getUrl("/teacher"));
  await expect(page).toHaveURL(/\/login/);
  await expect(page.getByText("No active membership for this account").first()).toBeVisible();
});

test("a teacher whose school is archived is signed out", async ({ page, context, undo }) => {
  const added = await addTeacher(undo);
  await db.update(school).set({ archivedAt: new Date() }).where(eq(school.id, added.schoolId));
  await signInWithEmail(context, added.email);
  await page.goto(getUrl("/teacher"));
  await expect(page).toHaveURL(/\/login/);
  await expect(page.getByText("No active membership for this account").first()).toBeVisible();
});

test("a teacher membership with no profile is signed out instead of looping", async ({
  page,
  context,
  undo,
}) => {
  const created = await createSchool(undo);
  const email = `teacher-${uniqueSuffix()}@test.com`;
  const userId = objectId("user");
  await db.transaction(async (tx) => {
    await tx.insert(user).values({ id: userId, email, name: "Teacher Without Profile" });
    await tx.insert(implementerMember).values({
      implementerId: created.implementerId,
      userId,
      role: ImplementerRole.TEACHER,
      identifier: null,
    });
  });
  undo(async () => {
    await db.delete(implementerMember).where(eq(implementerMember.userId, userId));
    await db.delete(user).where(eq(user.id, userId));
  });
  await signInWithEmail(context, email);
  await page.goto(getUrl("/teacher"));
  await expect(page).toHaveURL(/\/login/);
  await expect(
    page
      .getByText("Your teacher profile could not be loaded. Please contact your clinical lead.")
      .first(),
  ).toBeVisible();
});

test("a teacher views their profile but cannot edit it", async ({ page, context, undo }) => {
  const added = await addTeacher(undo);
  await signInWithEmail(context, added.email);
  await page.goto(getUrl("/teacher"), { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Test Teacher", exact: true }).click();
  await page.getByRole("menuitem", { name: "My Profile" }).click();
  const profile = page.getByRole("dialog", { name: "View profile" });
  await expect(profile.getByRole("textbox").first()).toHaveValue("Test Teacher");
  for (const field of await profile.getByRole("textbox").all()) {
    await expect(field).toBeDisabled();
  }
  await expect(profile.getByRole("button", { name: "Update & Save" })).toHaveCount(0);
});
