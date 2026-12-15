import type { BrowserContext } from "@playwright/test";
import { expect, test } from "#/tests/fixtures";

import { CONSENT_COOKIE, parseConsent } from "#/lib/consent";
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
