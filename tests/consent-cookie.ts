import { CONSENT_COOKIE, NO_OPTIONAL_CONSENT, serializeConsent } from "../lib/consent";

/**
 * A recorded "only necessary" choice, so the cookie banner does not cover what a test clicks and no
 * optional tracking runs. Every context starts with it (playwright.config.ts) and sign-in adds it
 * back after `clearCookies`; tests/e2e/cookie-consent.spec.ts starts without it.
 */
export const consentCookie = {
  name: CONSENT_COOKIE,
  value: serializeConsent(NO_OPTIONAL_CONSENT),
  domain: "localhost",
  path: "/",
  expires: -1,
  httpOnly: false,
  secure: false,
  sameSite: "Lax" as const,
};
