import { eq, sql } from "drizzle-orm";

import { db } from "#/db/client";
import { ImplementerRole } from "#/db/enums";
import { implementerMember, teacher, user } from "#/db/schema";
import { addImplementerMember } from "#/lib/actions/admin/members";
import { objectId } from "#/lib/crypto";
import { expect, test, type Undo } from "#/tests/fixtures";
import { required, signInAs, signInWithEmail, uniqueSuffix } from "#/tests/helpers";
import { getUrl } from "#/tests/pages/helpers";

const CONFIDENTIALITY_STATEMENT =
  "I will keep student information confidential and use this platform only for my school's referral role.";

/** A school of the default project with no active teacher, so a test can add one of its own. */
async function schoolWithoutTeacher() {
  const {
    rows: [row],
  } = await db.execute<{ id: string; schoolName: string; implementerId: string }>(sql`
    select s.id, s.school_name as "schoolName", h.implementer_id as "implementerId"
    from schools s
    join hubs h on h.id = s.hub_id
    join projects p on p.id = h.project_id and p.is_default
    where s.archived_at is null
      and not exists (select 1 from teachers t where t.school_id = s.id and t.archived_at is null)
    order by random()
    limit 1`);
  required(row, "a school without a teacher");
  return row;
}

async function addTeacher(undo: Undo, archivedAt: Date | null = null) {
  const school = await schoolWithoutTeacher();
  const email = `teacher-${uniqueSuffix()}@test.com`;
  const teacherId = objectId("tch");
  await db.transaction(async (tx) => {
    await tx.insert(teacher).values({
      id: teacherId,
      implementerId: school.implementerId,
      schoolId: school.id,
      teacherName: "Test Teacher",
      teacherEmail: email,
      archivedAt,
    });
    await addImplementerMember(tx, {
      implementerId: school.implementerId,
      email,
      name: "Test Teacher",
      role: ImplementerRole.TEACHER,
      identifier: teacherId,
    });
  });
  undo(async () => {
    await db.transaction(async (tx) => {
      await tx.delete(implementerMember).where(eq(implementerMember.identifier, teacherId));
      await tx.delete(teacher).where(eq(teacher.id, teacherId));
      await tx.delete(user).where(eq(user.email, email));
    });
  });
  return { teacherId, email, schoolName: school.schoolName };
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
