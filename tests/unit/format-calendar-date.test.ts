import { describe, expect, it, vi } from "vitest";

import { formatCalendarDate } from "#/lib/date-utils";

describe("a date column, shown", () => {
  it("is the stored date, even west of UTC where its midnight is the day before", () => {
    vi.stubEnv("TZ", "America/New_York");
    expect(formatCalendarDate(new Date("2026-03-12T00:00:00.000Z"))).toBe("12 Mar 2026");
    expect(formatCalendarDate(new Date("2026-01-01T00:00:00.000Z"))).toBe("01 Jan 2026");
  });

  it("is the stored date east of UTC too", () => {
    vi.stubEnv("TZ", "Pacific/Kiritimati");
    expect(formatCalendarDate(new Date("2026-12-31T00:00:00.000Z"))).toBe("31 Dec 2026");
  });
});
