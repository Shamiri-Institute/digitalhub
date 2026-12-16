import type { BrowserContext, Locator, Page } from "@playwright/test";
import { eq, inArray, sql } from "drizzle-orm";

import { db } from "#/db/client";
import { ImplementerRole } from "#/db/enums";
import { implementerMember, school, teacher, user } from "#/db/schema";
import { addImplementerMember } from "#/lib/actions/admin/members";
import { objectId } from "#/lib/crypto";
import { otherHubOf } from "#/tests/delivery-helpers";
import { expect, test, type Undo } from "#/tests/fixtures";
import { required, signableMember, signInWithEmail, uniqueSuffix } from "#/tests/helpers";
import { chooseRowAction, getUrl, searchRows } from "#/tests/pages/helpers";

type Lead = { leadId: string; leadEmail: string; hubId: string; implementerId: string };

async function pickLead() {
  const {
    rows: [row],
  } = await db.execute<Lead>(sql`
    select cl.id as "leadId", u.email as "leadEmail", cl.assigned_hub_id as "hubId",
      h.implementer_id as "implementerId"
    from clinical_leads cl
    join hubs h on h.id = cl.assigned_hub_id
    join implementer_members m on m.identifier = cl.id and m.role = 'CLINICAL_LEAD'
      and ${signableMember()}
    join users u on u.id = m.user_id
    order by cl.id
    limit 1`);
  required(row, "a clinical lead who can sign in");
  return row;
}

/** A school of the lead's hub made for one test, with its own point person, and no teacher. */
async function createSchool(lead: Lead, undo: Undo) {
  const suffix = uniqueSuffix();
  const created = {
    id: objectId("sch"),
    schoolName: `E2E Teacher School ${suffix}`,
    pointPersonName: `Point Person ${suffix}`,
    pointPersonEmail: `e2e-point-${suffix}@example.com`,
    pointPersonPhone: "0712345678",
  };
  await db.insert(school).values({ ...created, visibleId: created.id, hubId: lead.hubId });
  undo(async () => {
    const teachers = await db
      .select({ id: teacher.id, email: teacher.teacherEmail })
      .from(teacher)
      .where(eq(teacher.schoolId, created.id));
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
      await tx.delete(school).where(eq(school.id, created.id));
    });
  });
  return created;
}

async function insertTeacher(lead: Lead, schoolId: string) {
  const suffix = uniqueSuffix();
  const added = {
    id: objectId("tch"),
    teacherName: `E2E Teacher ${suffix}`,
    teacherEmail: `e2e-teacher-${suffix}@example.com`,
    cellNumber: "254712000001",
    title: "Class teacher",
  };
  await db.transaction(async (tx) => {
    await tx.insert(teacher).values({ ...added, schoolId, implementerId: lead.implementerId });
    await addImplementerMember(tx, {
      implementerId: lead.implementerId,
      email: added.teacherEmail,
      name: added.teacherName,
      role: ImplementerRole.TEACHER,
      identifier: added.id,
    });
  });
  return added;
}

async function openTeachers(page: Page, context: BrowserContext, lead: Lead) {
  await signInWithEmail(context, lead.leadEmail);
  await page.goto(getUrl("/cl/teachers"));
}

async function fillTeacher(
  dialog: Locator,
  details: { name: string; email: string; phone: string; title: string },
) {
  await dialog.getByLabel("Full name").fill(details.name);
  await dialog.getByLabel("Email address").fill(details.email);
  await dialog.getByLabel("Phone number").fill(details.phone);
  await dialog.getByLabel("Title").fill(details.title);
}

async function landsOn(context: BrowserContext, email: string) {
  await signInWithEmail(context, email);
  const page = await context.newPage();
  await page.goto(getUrl("/teacher"));
  const path = new URL(page.url()).pathname;
  await page.close();
  return path;
}

test("a clinical lead adds a teacher, starting from the school's point person", async ({
  page,
  context,
  browser,
  undo,
}) => {
  const lead = await pickLead();
  const created = await createSchool(lead, undo);
  await openTeachers(page, context, lead);

  const row = await searchRows(page, created.schoolName);
  await expect(row).toContainText("No teacher");
  await chooseRowAction(page, row, "Add teacher");
  const dialog = page.getByRole("dialog", { name: "Add teacher" });
  await expect(dialog.getByLabel("Full name")).toHaveValue(created.pointPersonName);
  await expect(dialog.getByLabel("Email address")).toHaveValue(created.pointPersonEmail);
  await expect(dialog.getByLabel("Phone number")).toHaveValue(created.pointPersonPhone);
  await expect(dialog.getByLabel("Title")).toHaveValue("");

  await dialog.getByLabel("Title").fill("Guidance and counselling teacher");
  await dialog.getByRole("button", { name: "Add teacher" }).click();
  await expect(dialog).toBeHidden();
  await page.reload();
  const added = await searchRows(page, created.schoolName);
  await expect(added).toContainText(created.pointPersonName);
  await expect(added).toContainText(created.pointPersonEmail);
  await expect(added).toContainText("Guidance and counselling teacher");

  const stored = await db.query.teacher.findFirst({
    where: (t, { eq }) => eq(t.schoolId, created.id),
    columns: { addedByClinicalLeadId: true },
  });
  expect(stored?.addedByClinicalLeadId).toBe(lead.leadId);
  const teacherContext = await browser.newContext();
  expect(await landsOn(teacherContext, created.pointPersonEmail)).toBe("/teacher");
  await teacherContext.close();
});

test("a teacher cannot be added with an email someone already signs in with", async ({
  page,
  context,
  undo,
}) => {
  const lead = await pickLead();
  const created = await createSchool(lead, undo);
  await openTeachers(page, context, lead);

  await chooseRowAction(page, await searchRows(page, created.schoolName), "Add teacher");
  const dialog = page.getByRole("dialog", { name: "Add teacher" });
  await dialog.getByLabel("Email address").fill(lead.leadEmail.toUpperCase());
  await dialog.getByLabel("Title").fill("Teacher");
  await dialog.getByRole("button", { name: "Add teacher" }).click();
  await expect(page.getByText("This email is already in use").first()).toBeVisible();

  expect(await db.$count(teacher, eq(teacher.schoolId, created.id))).toBe(0);
});

test("a school keeps one teacher when another is added from an open form", async ({
  page,
  context,
  undo,
}) => {
  const lead = await pickLead();
  const created = await createSchool(lead, undo);
  await openTeachers(page, context, lead);

  await chooseRowAction(page, await searchRows(page, created.schoolName), "Add teacher");
  const dialog = page.getByRole("dialog", { name: "Add teacher" });
  await dialog.getByLabel("Title").fill("Teacher");
  const first = await insertTeacher(lead, created.id);
  await dialog.getByRole("button", { name: "Add teacher" }).click();
  await expect(page.getByText("This school already has a teacher").first()).toBeVisible();

  await page.reload();
  await expect(await searchRows(page, created.schoolName)).toContainText(first.teacherName);
  expect(await db.$count(teacher, eq(teacher.schoolId, created.id))).toBe(1);
});

test("editing a teacher's email moves their login to it", async ({
  page,
  context,
  browser,
  undo,
}) => {
  const lead = await pickLead();
  const created = await createSchool(lead, undo);
  const edited = await insertTeacher(lead, created.id);
  const newEmail = `moved-${edited.teacherEmail}`;
  await openTeachers(page, context, lead);

  await chooseRowAction(page, await searchRows(page, created.schoolName), "Edit teacher");
  const dialog = page.getByRole("dialog", { name: `Edit ${edited.teacherName}` });
  await expect(dialog.getByLabel("Email address")).toHaveValue(edited.teacherEmail);
  await fillTeacher(dialog, {
    name: `${edited.teacherName} Renamed`,
    email: newEmail.toUpperCase(),
    phone: "0722000002",
    title: "Deputy principal",
  });
  await dialog.getByRole("button", { name: "Save changes" }).click();
  await expect(dialog).toBeHidden();
  await page.reload();
  const row = await searchRows(page, created.schoolName);
  await expect(row).toContainText(`${edited.teacherName} Renamed`);
  await expect(row).toContainText(newEmail);
  await expect(row).toContainText("Deputy principal");

  const teacherContext = await browser.newContext();
  expect(await landsOn(teacherContext, newEmail)).toBe("/teacher");
  await teacherContext.close();
  // The old email no longer names any user, so nobody can sign in with it.
  expect(await db.$count(user, eq(user.email, edited.teacherEmail))).toBe(0);
});

test("replacing a teacher archives them and adds the new teacher", async ({
  page,
  context,
  browser,
  undo,
}) => {
  const lead = await pickLead();
  const created = await createSchool(lead, undo);
  const replaced = await insertTeacher(lead, created.id);
  const suffix = uniqueSuffix();
  const replacement = {
    name: `E2E Replacement ${suffix}`,
    email: `e2e-replacement-${suffix}@example.com`,
    phone: "0733000003",
    title: "Teacher counsellor",
  };
  await openTeachers(page, context, lead);

  await chooseRowAction(page, await searchRows(page, created.schoolName), "Replace teacher");
  const dialog = page.getByRole("dialog", { name: `Replace ${replaced.teacherName}` });
  await expect(dialog).toContainText(`${replaced.teacherName} loses access to the platform.`);
  await fillTeacher(dialog, replacement);
  await dialog.getByRole("button", { name: "Replace teacher" }).click();
  await expect(dialog).toBeHidden();
  await page.reload();
  const row = await searchRows(page, created.schoolName);
  await expect(row).toContainText(replacement.name);
  await expect(row).not.toContainText(replaced.teacherName);

  const oldContext = await browser.newContext();
  expect(await landsOn(oldContext, replaced.teacherEmail)).toBe("/login");
  await oldContext.close();
  const newContext = await browser.newContext();
  expect(await landsOn(newContext, replacement.email)).toBe("/teacher");
  await newContext.close();
  // Kept, so restoring the old teacher would give their access back.
  expect(await db.$count(implementerMember, eq(implementerMember.identifier, replaced.id))).toBe(1);
});

test("a clinical lead sees only their hub's schools", async ({ page, context, undo }) => {
  const lead = await pickLead();
  const own = await createSchool(lead, undo);
  const elsewhere = await createSchool({ ...lead, hubId: await otherHubOf(lead.hubId) }, undo);
  await openTeachers(page, context, lead);

  await expect(await searchRows(page, own.schoolName)).toHaveCount(1);
  await expect(await searchRows(page, elsewhere.schoolName)).toHaveCount(0);
});

test("a school that drops out while its add form is open gets no teacher", async ({
  page,
  context,
  undo,
}) => {
  const lead = await pickLead();
  const created = await createSchool(lead, undo);
  await openTeachers(page, context, lead);

  await chooseRowAction(page, await searchRows(page, created.schoolName), "Add teacher");
  const dialog = page.getByRole("dialog", { name: "Add teacher" });
  await dialog.getByLabel("Title").fill("Teacher");
  await db.update(school).set({ droppedOut: true }).where(eq(school.id, created.id));
  await dialog.getByRole("button", { name: "Add teacher" }).click();
  await expect(page.getByText("School not found").first()).toBeVisible();
  expect(await db.$count(teacher, eq(teacher.schoolId, created.id))).toBe(0);

  // A teacher at a dropped-out school is signed out, so the school is not listed at all.
  await page.reload();
  await expect(page.getByRole("heading", { name: "Teachers" })).toBeVisible();
  await expect(await searchRows(page, created.schoolName)).toHaveCount(0);
});

test("a school moved to another hub while its add form is open gets no teacher", async ({
  page,
  context,
  undo,
}) => {
  const lead = await pickLead();
  const created = await createSchool(lead, undo);
  await openTeachers(page, context, lead);

  await chooseRowAction(page, await searchRows(page, created.schoolName), "Add teacher");
  const dialog = page.getByRole("dialog", { name: "Add teacher" });
  await dialog.getByLabel("Title").fill("Teacher");
  await db
    .update(school)
    .set({ hubId: await otherHubOf(lead.hubId) })
    .where(eq(school.id, created.id));
  await dialog.getByRole("button", { name: "Add teacher" }).click();
  await expect(page.getByText("School not found").first()).toBeVisible();

  // The school is in a hub whose teachers this lead cannot list.
  expect(await db.$count(teacher, eq(teacher.schoolId, created.id))).toBe(0);
});

test("a teacher whose school moved to another hub while their form is open is not changed", async ({
  page,
  context,
  undo,
}) => {
  const lead = await pickLead();
  const created = await createSchool(lead, undo);
  const kept = await insertTeacher(lead, created.id);
  await openTeachers(page, context, lead);

  await chooseRowAction(page, await searchRows(page, created.schoolName), "Edit teacher");
  const dialog = page.getByRole("dialog", { name: `Edit ${kept.teacherName}` });
  await dialog.getByLabel("Email address").fill(`moved-${kept.teacherEmail}`);
  await db
    .update(school)
    .set({ hubId: await otherHubOf(lead.hubId) })
    .where(eq(school.id, created.id));
  await dialog.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Teacher not found").first()).toBeVisible();

  const stored = await db.query.teacher.findFirst({
    where: (t, { eq }) => eq(t.id, kept.id),
    columns: { teacherEmail: true },
  });
  expect(stored?.teacherEmail).toBe(kept.teacherEmail);
  expect(await db.$count(user, eq(user.email, kept.teacherEmail))).toBe(1);
});
