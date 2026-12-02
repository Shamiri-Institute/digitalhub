// @vitest-environment node
import { format } from "date-fns";
import { expect, it } from "vitest";
import fc from "fast-check";

import { DISPLAY_DATE, DISPLAY_DATE_TIME, formatDateIn, formatDateTimeIn } from "#/lib/date-utils";

// fix(ui): one date format in forms (#1056)
export const commits = ["c362ba2b91894e505565763939c0c8b2951d17e5"] as const;

const DATE_TEXT = /^\d{2} [A-Z][a-z]{2} \d{4}$/;
const DATE_TIME_TEXT = /^\d{2} [A-Z][a-z]{2} \d{4}, \d{2}:\d{2}$/;
const ZONES = ["UTC", "Africa/Nairobi", "America/New_York", "Pacific/Auckland"] as const;
const instant = fc
  .integer({ min: Date.UTC(2001, 0, 1), max: Date.UTC(2035, 0, 1) })
  .map((ms) => new Date(ms));

it("renders every instant as 28 Oct 2026, in the viewer's zone and in form fields", () => {
  expect(DISPLAY_DATE).toBe("dd MMM yyyy");
  expect(DISPLAY_DATE_TIME).toBe("dd MMM yyyy, HH:mm");
  fc.assert(
    fc.property(instant, fc.constantFrom(...ZONES), (date, zone) => {
      expect(formatDateIn(date, zone)).toMatch(DATE_TEXT);
      expect(formatDateTimeIn(date, zone)).toMatch(DATE_TIME_TEXT);
      expect(format(date, DISPLAY_DATE)).toMatch(DATE_TEXT);
    }),
  );
});
