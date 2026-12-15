// @vitest-environment node
import { describe, expect, it } from "vitest";

import {
  ALL_OPTIONAL_CONSENT,
  CONSENT_VERSION,
  consentCookieValue,
  NO_OPTIONAL_CONSENT,
  parseConsent,
  serializeConsent,
} from "#/lib/consent";

const givenAt = new Date("2026-12-15T09:30:00Z");

describe("consent record", () => {
  it("keeps each purpose, the notice version and the time of the choice", () => {
    const value = serializeConsent({ replay: true, performance: false }, givenAt);
    expect(value).toBe(`v${CONSENT_VERSION}.replay-1.performance-0.${givenAt.getTime() / 1000}`);
    expect(parseConsent(value)).toEqual({
      replay: true,
      performance: false,
      version: CONSENT_VERSION,
      givenAt,
    });
  });

  it("round-trips accepting and rejecting everything", () => {
    for (const choices of [ALL_OPTIONAL_CONSENT, NO_OPTIONAL_CONSENT]) {
      expect(parseConsent(serializeConsent(choices, givenAt))).toMatchObject(choices);
    }
  });

  it("treats a missing, malformed or outdated record as no consent", () => {
    const current = serializeConsent(ALL_OPTIONAL_CONSENT, givenAt);
    for (const value of [
      undefined,
      null,
      "",
      "yes",
      current.replace(`v${CONSENT_VERSION}`, `v${CONSENT_VERSION - 1}`),
      current.replace(`v${CONSENT_VERSION}`, `v${CONSENT_VERSION + 1}`),
      current.replace("replay-1", "replay-yes"),
      current.replace("replay-1.", ""),
      current.replace(/\.\d+$/, ".soon"),
      current.replace(/\.\d+$/, ".0"),
      `${current}.extra`,
    ]) {
      expect(parseConsent(value), String(value)).toBeNull();
    }
  });

  it("finds the consent cookie among others", () => {
    const value = serializeConsent(NO_OPTIONAL_CONSENT, givenAt);
    expect(consentCookieValue(`tz=Africa%2FNairobi; consent=${value}; other=1`)).toBe(value);
    expect(consentCookieValue("tz=Africa%2FNairobi; notconsent=1")).toBeNull();
    expect(consentCookieValue("")).toBeNull();
  });
});
