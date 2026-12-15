/**
 * The viewer's choice about optional cookies and tracking, stored in a cookie on their device.
 *
 * Kenya's Data Protection Act, 2019 asks for consent that is express, specific, informed and freely
 * given, that can be withdrawn at any time, and that the controller can show was given (s. 32). So
 * nothing optional runs until the viewer opts in, each purpose is chosen on its own, and the record
 * keeps the version of the notice they saw and when they chose. Raising `CONSENT_VERSION` (when the
 * notice or the list of purposes changes) asks everyone again.
 *
 * Strictly necessary storage needs no consent and is not listed here: the sign-in session cookie,
 * the `tz` time-zone cookie and this cookie itself. Sentry error reports are always sent too: they
 * store nothing on the device, carry no recording, and keep the Hub working (legitimate interests);
 * the notice lists them under "always on".
 *
 * The cookie is the choice in force on this device. A signed-in user's choices are also logged on
 * the server (`cookieConsent` in db/schema.ts) as Shamiri's own evidence of them.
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

/**
 * The consent `value` records, or null when there is none to rely on: no cookie, a malformed one,
 * or one given for an earlier version of the notice. Null means only necessary storage may be used.
 */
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

/** The raw consent cookie in a `Cookie` header or `document.cookie` string, if there is one. */
export function consentCookieValue(cookieHeader: string) {
  for (const pair of cookieHeader.split(";")) {
    const [name, ...value] = pair.trim().split("=");
    if (name === CONSENT_COOKIE) return decodeURIComponent(value.join("="));
  }
  return null;
}
