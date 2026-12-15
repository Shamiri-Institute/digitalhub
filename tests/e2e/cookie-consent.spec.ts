import type { BrowserContext } from "@playwright/test";
import { expect, test } from "#/tests/fixtures";

import { and, eq } from "drizzle-orm";

import { db } from "#/db/client";
import { cookieConsent } from "#/db/schema";
import { CONSENT_COOKIE, parseConsent } from "#/lib/consent";
import { signInAs } from "#/tests/helpers";
import { getUrl } from "#/tests/pages/helpers";

// These tests start without the "only necessary" choice every other test is given.
test.use({ storageState: { cookies: [], origins: [] } });

async function recordedConsent(context: BrowserContext) {
  const cookie = (await context.cookies()).find(({ name }) => name === CONSENT_COOKIE);
  return parseConsent(cookie?.value);
}

test("the login page asks before any optional cookie, and rejecting takes one click", async ({
  context,
  page,
}) => {
  await page.goto(getUrl("/login"));
  const notice = page.getByRole("region", { name: "Cookies on Shamiri Hub" });
  await expect(notice).toBeVisible();
  expect(await recordedConsent(context)).toBeNull();

  await notice.getByRole("button", { name: "Reject optional" }).click();
  await expect(notice).toBeHidden();
  expect(await recordedConsent(context)).toMatchObject({ replay: false, performance: false });

  await page.reload();
  await expect(page.getByRole("heading", { name: "Cookies on Shamiri Hub" })).toBeHidden();
});

test("each optional purpose is chosen on its own, and nothing is pre-ticked", async ({
  context,
  page,
}) => {
  await page.goto(getUrl("/login"));
  const notice = page.getByRole("region", { name: "Cookies on Shamiri Hub" });
  await notice.getByRole("button", { name: "Manage cookies" }).click();

  const replay = notice.getByRole("checkbox", { name: "Error replays" });
  const performance = notice.getByRole("checkbox", { name: "Performance measurement" });
  await expect(replay).not.toBeChecked();
  await expect(performance).not.toBeChecked();
  await expect(notice.getByRole("checkbox", { name: /Strictly necessary/ })).toBeChecked();

  await performance.click();
  await notice.getByRole("button", { name: "Save choices" }).click();
  await expect(notice).toBeHidden();
  expect(await recordedConsent(context)).toMatchObject({ replay: false, performance: true });
});

async function loggedChoices(userId: string, givenAt: Date) {
  return db
    .select({ replay: cookieConsent.replay, performance: cookieConsent.performance })
    .from(cookieConsent)
    .where(and(eq(cookieConsent.userId, userId), eq(cookieConsent.givenAt, givenAt)));
}

test("a signed-in user's choices are logged on the server, withdrawals included", async ({
  context,
  page,
  undo,
}) => {
  const user = await signInAs(context, "SUPERVISOR");
  const rejected = await recordedConsent(context);
  if (!rejected) throw new Error("sign-in should carry a recorded choice");
  undo(() => db.delete(cookieConsent).where(eq(cookieConsent.userId, user.id)));

  // The choice made before signing in reaches the log on the first signed-in page.
  await page.goto(getUrl("/sc/schools"));
  await expect
    .poll(() => loggedChoices(user.id, rejected.givenAt))
    .toEqual([{ replay: false, performance: false }]);

  // A new choice from Cookie settings is a new row; the earlier one stays.
  await page.getByRole("button", { name: "Cookie settings" }).click();
  const notice = page.getByRole("region", { name: "Cookies on Shamiri Hub" });
  await notice.getByRole("button", { name: "Accept all" }).click();
  await expect(notice).toBeHidden();
  const accepted = await recordedConsent(context);
  if (!accepted) throw new Error("accepting should record a choice");
  expect(accepted).toMatchObject({ replay: true, performance: true });
  await expect
    .poll(() => loggedChoices(user.id, accepted.givenAt))
    .toEqual([{ replay: true, performance: true }]);
  expect(await loggedChoices(user.id, rejected.givenAt)).toHaveLength(1);
});
