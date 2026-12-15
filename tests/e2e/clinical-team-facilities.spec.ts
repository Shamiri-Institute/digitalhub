import type { BrowserContext, Page } from "@playwright/test";
import { eq } from "drizzle-orm";

import { db } from "#/db/client";
import { referralFacility } from "#/db/schema";
import { objectId } from "#/lib/crypto";
import { expect, test, type Undo } from "#/tests/fixtures";
import { required, signInAs, signInWithEmail, uniqueSuffix } from "#/tests/helpers";
import { chooseRowAction, getUrl, searchRows, waitForHydration } from "#/tests/pages/helpers";
import { pickUser, type Role } from "#/tests/platform-routes";

type ClinicalTeamMember = { email: string; hubId: string; hubName: string };

/** The seeded clinical team member and their seeded hub, which no test creates or deletes. */
async function pickClinicalTeamMember(): Promise<ClinicalTeamMember> {
  const member = await pickUser("CLINICAL_TEAM");
  const profile = await db.query.clinicalTeam.findFirst({
    where: (ct, { eq }) => eq(ct.id, member.identifier ?? ""),
    with: { assignedHub: { columns: { id: true, hubName: true } } },
  });
  required(profile?.assignedHub, "the clinical team member's hub");
  return {
    email: member.email,
    hubId: profile.assignedHub.id,
    hubName: profile.assignedHub.hubName,
  };
}

function facilityName() {
  return `E2E Facility ${uniqueSuffix()}`;
}

function removeFacilitiesNamed(undo: Undo, name: string) {
  undo(() => db.delete(referralFacility).where(eq(referralFacility.name, name)));
}

async function insertFacility(member: ClinicalTeamMember, undo: Undo) {
  const name = facilityName();
  removeFacilitiesNamed(undo, name);
  await db.insert(referralFacility).values({
    id: objectId("fac"),
    hubId: member.hubId,
    name,
    level: 4,
    ownership: "PUBLIC",
    services: ["COUNSELLING"],
    mentalHealthContactName: `Nurse ${name}`,
    mentalHealthContactPhone: "0712000101",
  });
  return name;
}

async function openFacilities(page: Page, context: BrowserContext, member: ClinicalTeamMember) {
  await signInWithEmail(context, member.email);
  await page.goto(getUrl("/ct/facilities"));
}

async function fillRequiredFields(page: Page, member: ClinicalTeamMember, name: string) {
  const addButton = page.getByRole("button", { name: "Add facility" });
  await waitForHydration(addButton);
  await addButton.click();
  const dialog = page.getByRole("dialog", { name: "Add facility" });
  await dialog.getByRole("textbox", { name: "Name", exact: true }).fill(name);
  await dialog.getByRole("combobox", { name: "Hub" }).click();
  await page.getByRole("option", { name: member.hubName, exact: true }).click();
  await dialog.getByLabel("Mental health contact").fill(`Nurse ${name}`);
  await dialog.getByRole("textbox", { name: "Phone number", exact: true }).fill("0712000102");
  return dialog;
}

test("a clinical team member adds a facility and it is listed", async ({ page, context, undo }) => {
  const member = await pickClinicalTeamMember();
  const name = facilityName();
  removeFacilitiesNamed(undo, name);
  await openFacilities(page, context, member);

  const dialog = await fillRequiredFields(page, member, name);
  await dialog.getByRole("combobox", { name: "Level" }).click();
  await page.getByRole("option", { name: "Level 5" }).click();
  await dialog.getByRole("checkbox", { name: "Psychiatry" }).click();
  await dialog.getByRole("checkbox", { name: "Adolescent clinic" }).click();
  await dialog.getByRole("checkbox", { name: "Handles emergencies" }).click();
  await dialog.getByLabel("Emergency phone number").fill("0712000199");
  await dialog.getByRole("button", { name: "Add facility" }).click();
  await expect(dialog).toBeHidden();

  await page.reload();
  const row = await searchRows(page, name);
  await expect(row.getByRole("cell")).toHaveText([
    name,
    member.hubName,
    "5",
    "Psychiatry, Adolescent clinic",
    `Nurse ${name} +254 712 000102`,
    "+254 712 000199",
    "",
  ]);
});

test("a clinical team member edits a facility", async ({ page, context, undo }) => {
  const member = await pickClinicalTeamMember();
  const name = await insertFacility(member, undo);
  await openFacilities(page, context, member);

  await chooseRowAction(page, await searchRows(page, name), "Edit facility");
  const dialog = page.getByRole("dialog", { name: `Edit ${name}` });
  await expect(dialog.getByLabel("Mental health contact")).toHaveValue(`Nurse ${name}`);
  await dialog.getByLabel("Mental health contact").fill(`Dr ${name}`);
  await dialog.getByRole("checkbox", { name: "Substance use" }).click();
  await dialog.getByRole("button", { name: "Save changes" }).click();
  await expect(dialog).toBeHidden();

  await page.reload();
  const row = await searchRows(page, name);
  await expect(row).toContainText(`Dr ${name}`);
  await expect(row).toContainText("Counselling, Substance use");
  await expect(row).not.toContainText(`Nurse ${name}`);
});

test("a clinical team member archives a facility, which leaves the list", async ({
  page,
  context,
  undo,
}) => {
  const member = await pickClinicalTeamMember();
  const name = await insertFacility(member, undo);
  await openFacilities(page, context, member);

  await chooseRowAction(page, await searchRows(page, name), "Archive facility");
  const dialog = page.getByRole("dialog", { name: `Archive ${name}?` });
  await dialog.getByRole("button", { name: "Archive facility" }).click();
  await expect(dialog).toBeHidden();

  await page.reload();
  await expect(await searchRows(page, name)).toHaveCount(0);
});

test("a facility that handles emergencies needs an emergency number", async ({
  page,
  context,
  undo,
}) => {
  const member = await pickClinicalTeamMember();
  const name = facilityName();
  removeFacilitiesNamed(undo, name);
  await openFacilities(page, context, member);

  const dialog = await fillRequiredFields(page, member, name);
  await dialog.getByRole("checkbox", { name: "Handles emergencies" }).click();
  await dialog.getByRole("button", { name: "Add facility" }).click();
  await expect(dialog.getByText("Please enter the emergency phone number")).toBeVisible();
  await dialog.getByRole("button", { name: "Cancel" }).click();

  await page.reload();
  await expect(await searchRows(page, name)).toHaveCount(0);
});

const otherRoles: { role: Role; home: string }[] = [
  { role: "CLINICAL_LEAD", home: "/cl/clinical" },
  { role: "SUPERVISOR", home: "/sc/schedule" },
];

for (const { role, home } of otherRoles) {
  test(`a ${role} cannot open the facility list`, async ({ page, context }) => {
    await signInAs(context, role);
    await page.goto(getUrl("/ct/facilities"));
    await expect(page).toHaveURL(getUrl(home));
  });
}
