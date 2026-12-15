"use server";

import * as Sentry from "@sentry/nextjs";
import { cookies } from "next/headers";

import { db } from "#/db/client";
import { cookieConsent } from "#/db/schema";
import { getCachedSession } from "#/lib/auth";
import { CONSENT_COOKIE, parseConsent } from "#/lib/consent";

// Takes no arguments: the only input is the consent cookie the request carries.
// no-refresh: no page shows the log; the banner already reflects the choice from the cookie
export async function recordConsent() {
  try {
    const consent = parseConsent((await cookies()).get(CONSENT_COOKIE)?.value);
    if (!consent) return;
    const userId = (await getCachedSession())?.user.id;
    if (!userId) return;
    await db
      .insert(cookieConsent)
      .values({
        userId,
        replay: consent.replay,
        performance: consent.performance,
        noticeVersion: consent.version,
        givenAt: consent.givenAt,
      })
      .onConflictDoNothing();
  } catch (error) {
    // The choice already applies in the browser; a lost log row must not break the page.
    Sentry.captureException(error);
  }
}
