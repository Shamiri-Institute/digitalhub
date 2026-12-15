import { CONSENT_COOKIE, NO_OPTIONAL_CONSENT, serializeConsent } from "../lib/consent";

// A saved "only necessary" choice, so the banner never covers what a test clicks.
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
