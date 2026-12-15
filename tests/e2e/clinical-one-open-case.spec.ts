import type { Page } from "@playwright/test";
import { and, eq, ne } from "drizzle-orm";

import { db } from "#/db/client";
import { clinicalScreeningInfo, interventionSession } from "#/db/schema";
import { expect, test } from "#/tests/fixtures";
import { createSupervisorCase, type HubTeam, pickHubTeam } from "#/tests/clinical-helpers";
import { raceOnRow, required, signInWithEmail, uniqueSuffix } from "#/tests/helpers";
import { getUrl, searchRows } from "#/tests/pages/helpers";

async function schoolName(team: HubTeam) {
  const school = await db.query.school.findFirst({
    where: (s, { eq }) => eq(s.id, team.schoolId),
    columns: { schoolName: true },
  });
  required(school, "the team's school");
  // "Add clinical case" asks for the session the case was flagged at, so the school needs one.
  const sessions = await db.$count(
    interventionSession,
    eq(interventionSession.schoolId, team.schoolId),
  );
  required(sessions, "a session at the team's school");
  return school.schoolName;
}

async function fillCaseForExistingStudent(
  page: Page,
  school: string,
  studentName: string,
  pseudonym = `e2e-one-open-${uniqueSuffix()}`,
) {
  await page.getByRole("button", { name: "New case" }).click();
  const dialog = page.getByRole("dialog", { name: "Add clinical case" });
  await dialog.getByRole("button", { name: "Select a school..." }).click();
  await page.getByPlaceholder("Search schools...").fill(school);
  await page.getByRole("option", { name: school, exact: true }).click();
  await dialog.getByRole("button", { name: "Select a student..." }).click();
  await page.getByPlaceholder("Search students...").fill(studentName);
  await page.getByRole("option", { name: studentName, exact: true }).click();
  await dialog.getByRole("textbox", { name: "Pseudonym", exact: true }).fill(pseudonym);
  await dialog.getByRole("combobox").filter({ hasText: "Select initial contact" }).click();
  await page.getByRole("option", { name: "Student", exact: true }).click();
  await dialog.getByRole("combobox").filter({ hasText: "Select session" }).click();
  await page.getByRole("option").first().click();
  return { dialog, pseudonym, save: dialog.getByRole("button", { name: "Save" }) };
}

async function addCaseForExistingStudent(page: Page, school: string, studentName: string) {
  const filled = await fillCaseForExistingStudent(page, school, studentName);
  await filled.save.click();
  return filled;
}

test("a student gets a second case only once every earlier case is terminated", async ({
  page,
  context,
  undo,
}) => {
  const team = await pickHubTeam();
  const school = await schoolName(team);
  const firstCase = await createSupervisorCase(team, undo);

  await signInWithEmail(context, team.supervisorEmail);
  await page.goto(getUrl("/sc/clinical"));
  const refused = await addCaseForExistingStudent(page, school, firstCase.studentName);
  await expect(
    page.getByText("This student already has an open clinical case").first(),
  ).toBeVisible();
  await expect(refused.dialog).toBeVisible();

  await db
    .update(clinicalScreeningInfo)
    .set({ caseStatus: "Terminated" })
    .where(eq(clinicalScreeningInfo.id, firstCase.caseId));
  await page.reload();
  const accepted = await addCaseForExistingStudent(page, school, firstCase.studentName);
  // createSupervisorCase removes the student, so the new case must go first.
  undo(() =>
    db.delete(clinicalScreeningInfo).where(eq(clinicalScreeningInfo.pseudonym, accepted.pseudonym)),
  );
  await expect(accepted.dialog).toBeHidden();

  await page.reload();
  await expect(await searchRows(page, refused.pseudonym)).toHaveCount(0);
  await expect(await searchRows(page, accepted.pseudonym)).toContainText(/active/i);
});

test("a case added for one student from two tabs at once is saved once", async ({
  page,
  context,
  undo,
}) => {
  test.slow();
  const team = await pickHubTeam();
  const school = await schoolName(team);
  const earlierCase = await createSupervisorCase(team, undo);
  const [terminated] = await db
    .update(clinicalScreeningInfo)
    .set({ caseStatus: "Terminated" })
    .where(eq(clinicalScreeningInfo.id, earlierCase.caseId))
    .returning({ studentId: clinicalScreeningInfo.studentId });
  required(terminated, "the earlier case");
  const { studentId } = terminated;
  // createSupervisorCase removes the student, so the new cases must go first.
  undo(() =>
    db
      .delete(clinicalScreeningInfo)
      .where(
        and(
          eq(clinicalScreeningInfo.studentId, studentId),
          ne(clinicalScreeningInfo.id, earlierCase.caseId),
        ),
      ),
  );
  await signInWithEmail(context, team.supervisorEmail);
  const otherTab = await context.newPage();
  await page.goto(getUrl("/sc/clinical"));
  await otherTab.goto(getUrl("/sc/clinical"));
  const raceLabel = `e2e-race-${uniqueSuffix()}`;
  const first = await fillCaseForExistingStudent(
    page,
    school,
    earlierCase.studentName,
    `${raceLabel}-a`,
  );
  const second = await fillCaseForExistingStudent(
    otherTab,
    school,
    earlierCase.studentName,
    `${raceLabel}-b`,
  );

  await raceOnRow("students", studentId, async (waitForWaiting) => {
    await first.save.click();
    await waitForWaiting(1);
    await second.save.click();
    await waitForWaiting(2);
  });

  const refusal = "This student already has an open clinical case";
  await expect
    .poll(
      async () =>
        (await page.getByText(refusal).count()) + (await otherTab.getByText(refusal).count()),
    )
    .toBeGreaterThan(0);
  await page.reload();
  await expect(await searchRows(page, raceLabel)).toHaveCount(1);
});
