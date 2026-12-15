/**
 * The viewer's choice about optional cookies, kept in a cookie on their device.
 *
 * Built to the stricter of Kenya's data protection law (as the ODPC applies it) and the GDPR: opt-in
 * per purpose, withdrawal as easy as consent, and a record Shamiri can show. Raise `CONSENT_VERSION`
 * when the notice or its purposes change, to ask everyone again.
 *
 * Needing no consent, and so not listed: the session and `tz` cookies, this cookie, and Sentry error
 * reports (no device storage, no recording).
 */

export const CONSENT_COOKIE = "consent";
export const CONSENT_VERSION = 1;
export const CONSENT_MAX_AGE_SECONDS = 365 * 24 * 60 * 60;

export type ConsentChoices = {
  /** Sentry Session Replay: a masked recording of what happens on screen, kept to debug errors. */
  replay: boolean;
  /** Vercel Speed Insights: page load timings, without cookies or identifiers. */
  performance: boolean;
};

export type Consent = ConsentChoices & { version: number; givenAt: Date };

export const NO_OPTIONAL_CONSENT: ConsentChoices = { replay: false, performance: false };
export const ALL_OPTIONAL_CONSENT: ConsentChoices = { replay: true, performance: true };

const PURPOSES = ["replay", "performance"] as const satisfies ReadonlyArray<keyof ConsentChoices>;

/** `v1.replay-1.performance-0.1765790000`: version, one flag per purpose, then the Unix time. */
export function serializeConsent(choices: ConsentChoices, givenAt = new Date()) {
  const flags = PURPOSES.map((purpose) => `${purpose}-${choices[purpose] ? 1 : 0}`);
  return [`v${CONSENT_VERSION}`, ...flags, Math.floor(givenAt.getTime() / 1000)].join(".");
}

/** Null for a missing or malformed cookie, or one given for an earlier notice version. */
export function parseConsent(value: string | null | undefined): Consent | null {
  if (!value) return null;
  const parts = value.split(".");
  if (parts.length !== PURPOSES.length + 2) return null;
  const [version, ...rest] = parts;
  if (version !== `v${CONSENT_VERSION}`) return null;

  const choices: Partial<ConsentChoices> = {};
  for (const [index, purpose] of PURPOSES.entries()) {
    const flag = rest[index];
    if (flag !== `${purpose}-0` && flag !== `${purpose}-1`) return null;
    choices[purpose] = flag.endsWith("-1");
  }

  const seconds = Number(rest[PURPOSES.length]);
  if (!Number.isSafeInteger(seconds) || seconds <= 0) return null;
  return {
    replay: choices.replay ?? false,
    performance: choices.performance ?? false,
    version: CONSENT_VERSION,
    givenAt: new Date(seconds * 1000),
  };
}

export function consentCookieValue(cookieHeader: string) {
  for (const pair of cookieHeader.split(";")) {
    const [name, ...value] = pair.trim().split("=");
    if (name === CONSENT_COOKIE) return decodeURIComponent(value.join("="));
  }
  return null;
}
