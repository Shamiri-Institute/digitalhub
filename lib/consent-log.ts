import "server-only";

import * as Sentry from "@sentry/nextjs";

import { db } from "#/db/client";
import { cookieConsent } from "#/db/schema";
import { parseConsent } from "#/lib/consent";

/** Logs the choice in `cookieValue` for the user; a choice already logged is skipped. */
export async function logConsent(userId: string, cookieValue: string | undefined) {
  const consent = parseConsent(cookieValue);
  if (!consent) return;
  try {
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
