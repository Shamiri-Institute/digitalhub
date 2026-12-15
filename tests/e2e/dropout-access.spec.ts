import type { BrowserContext, Page } from "@playwright/test";
import { eq } from "drizzle-orm";

import { db } from "#/db/client";
import { fellow, supervisor } from "#/db/schema";
import { roleHome } from "#/lib/auth/role-home";
import { addFellowWithLogin, createSupervisedSession } from "#/tests/delivery-helpers";
import { expect, test, type Undo } from "#/tests/fixtures";
import { signInWithEmail } from "#/tests/helpers";
import { chooseRowAction, getUrl, searchRows } from "#/tests/pages/helpers";

async function signedInPage(context: BrowserContext, email: string, undo: Undo) {
  await signInWithEmail(context, email);
  const page = await context.newPage();
  undo(() => page.close());
  return page;
}

// A page goes on making requests after it loads: production builds prefetch the links in view, and
// the sign-in page loads a script from the app. Whichever request first finds the membership ended
// signs the person out and is the one told why. So an open session is only checked to have ended,
// and the page is then left blank, so that after a new sign-in the test's request is the only one.
async function expectSessionEnded(page: Page) {
  await page.goto(getUrl("/"));
  await expect(page).toHaveURL(/\/login/);
  await page.goto("about:blank");
}

async function expectSignedOut(page: Page) {
  await page.goto(getUrl("/"));
  await expect(page).toHaveURL(/\/login/);
  await expect(page.getByText("No active membership for this account").first()).toBeVisible();
}

async function confirmDropout(page: Page) {
  await page.getByRole("combobox", { name: /^Select reason/ }).click();
  await page.getByRole("option").first().click();
  await page.getByRole("button", { name: "Submit" }).click();
  await page
    .getByRole("dialog")
    .filter({ hasText: "Confirm drop out" })
    .getByRole("button", { name: "Confirm" })
    .click();
}

test("a dropped-out supervisor cannot sign in until the dropout is undone", async ({
  page,
  context,
  browser,
  undo,
}) => {
  const supervised = await createSupervisedSession(undo);
  const supervisorContext = await browser.newContext();
  undo(() => supervisorContext.close());
  const supervisorPage = await signedInPage(supervisorContext, supervised.supervisorEmail, undo);
  await supervisorPage.goto(getUrl("/"));
  await expect(supervisorPage).toHaveURL(new RegExp(`${roleHome.SUPERVISOR}/`));

  await signInWithEmail(context, supervised.coordinatorEmail);
  await page.goto(getUrl("/hc/supervisors"));
  await chooseRowAction(
    page,
    await searchRows(page, supervised.supervisorName),
    "Drop out supervisor",
  );
  await confirmDropout(page);
  await expect(
    page.getByText(`${supervised.supervisorName} successfully dropped out.`).first(),
  ).toBeVisible();

  // The open session ends, and a new one does not get them back in.
  await expectSessionEnded(supervisorPage);
  await signInWithEmail(supervisorContext, supervised.supervisorEmail);
  await expectSignedOut(supervisorPage);

  await page.goto(getUrl("/hc/supervisors"));
  await chooseRowAction(page, await searchRows(page, supervised.supervisorName), "Undo drop out");
  await page
    .getByRole("dialog", { name: "Undo drop out supervisor?" })
    .getByRole("button", { name: "Undo" })
    .click();
  await expect(
    page.getByText(`${supervised.supervisorName} successfully un-dropped.`).first(),
  ).toBeVisible();

  await signInWithEmail(supervisorContext, supervised.supervisorEmail);
  await supervisorPage.goto(getUrl("/"));
  await expect(supervisorPage).toHaveURL(new RegExp(`${roleHome.SUPERVISOR}/`));
});

test("a dropped-out fellow cannot sign in until the dropout is undone", async ({
  page,
  context,
  browser,
  undo,
}) => {
  const supervised = await createSupervisedSession(undo);
  const leaving = await addFellowWithLogin(supervised, undo);
  const fellowContext = await browser.newContext();
  undo(() => fellowContext.close());
  const fellowPage = await signedInPage(fellowContext, leaving.fellowEmail, undo);
  await fellowPage.goto(getUrl("/"));
  await expect(fellowPage).toHaveURL(new RegExp(`${roleHome.FELLOW}/`));

  await signInWithEmail(context, supervised.coordinatorEmail);
  await page.goto(getUrl("/hc/fellows"));
  await chooseRowAction(page, await searchRows(page, leaving.fellowName), "Drop-out fellow");
  await confirmDropout(page);
  await expect(
    page.getByText(`${leaving.fellowName} successfully dropped out.`).first(),
  ).toBeVisible();

  await expectSessionEnded(fellowPage);
  await signInWithEmail(fellowContext, leaving.fellowEmail);
  await expectSignedOut(fellowPage);

  await page.goto(getUrl("/hc/fellows"));
  await chooseRowAction(page, await searchRows(page, leaving.fellowName), "Undo drop out");
  await page.getByRole("dialog").getByRole("button", { name: "Undo" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();

  await signInWithEmail(fellowContext, leaving.fellowEmail);
  await fellowPage.goto(getUrl("/"));
  await expect(fellowPage).toHaveURL(new RegExp(`${roleHome.FELLOW}/`));
});

// No page archives a fellow or supervisor; their rows are archived outside the app.
for (const role of ["SUPERVISOR", "FELLOW"] as const) {
  test(`an archived ${role.toLowerCase()} cannot sign in until they are unarchived`, async ({
    browser,
    undo,
  }) => {
    const supervised = await createSupervisedSession(undo);
    const person =
      role === "SUPERVISOR"
        ? { email: supervised.supervisorEmail, table: supervisor, id: supervised.supervisorId }
        : await addFellowWithLogin(supervised, undo).then((added) => ({
            email: added.fellowEmail,
            table: fellow,
            id: added.fellowId,
          }));
    const setArchivedAt = (archivedAt: Date | null) =>
      db.update(person.table).set({ archivedAt }).where(eq(person.table.id, person.id));
    const personContext = await browser.newContext();
    undo(() => personContext.close());
    const personPage = await signedInPage(personContext, person.email, undo);
    await personPage.goto(getUrl("/"));
    await expect(personPage).toHaveURL(new RegExp(`${roleHome[role]}/`));

    await setArchivedAt(new Date());
    undo(() => setArchivedAt(null));
    await expectSessionEnded(personPage);
    await signInWithEmail(personContext, person.email);
    await expectSignedOut(personPage);

    await setArchivedAt(null);
    await signInWithEmail(personContext, person.email);
    await personPage.goto(getUrl("/"));
    await expect(personPage).toHaveURL(new RegExp(`${roleHome[role]}/`));
  });
}
