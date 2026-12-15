"use server";

import { cookies } from "next/headers";

import { getCachedSession } from "#/lib/auth";
import { CONSENT_COOKIE } from "#/lib/consent";
import { logConsent } from "#/lib/consent-log";

// Takes no arguments: the only input is the consent cookie the request carries.
// no-refresh: no page shows the log; the banner already reflects the choice from the cookie
export async function recordConsent() {
  const userId = (await getCachedSession())?.user.id;
  if (userId) await logConsent(userId, (await cookies()).get(CONSENT_COOKIE)?.value);
}
