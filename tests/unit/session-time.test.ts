// @vitest-environment node
import { format } from "date-fns";
import { expect, it, vi } from "vitest";

import { sessionStartAt, sessionWallClock } from "#/lib/session-time";

it("reads a picked day and start time on the school's clock, wherever the browser is", () => {
  for (const browserZone of ["America/New_York", "Europe/London", "Asia/Tokyo", "Africa/Nairobi"]) {
    vi.stubEnv("TZ", browserZone);
    // A calendar hands back the picked day at the browser's midnight.
    const pickedDay = new Date(2026, 2, 8);

    expect(sessionStartAt(pickedDay, "9:00 AM")?.toISOString()).toBe("2026-03-08T06:00:00.000Z");
    expect(sessionStartAt(pickedDay, "12:30 PM")?.toISOString()).toBe("2026-03-08T09:30:00.000Z");
    expect(sessionStartAt(pickedDay, "12:15 AM")?.toISOString()).toBe("2026-03-07T21:15:00.000Z");
  }
});

it("refuses a start time that is not a time", () => {
  const pickedDay = new Date(2026, 2, 8);
  for (const startTime of ["", "13:00 PM", "-1:00 AM", ":00 AM", "9:75 AM", "9:00"]) {
    expect(sessionStartAt(pickedDay, startTime)).toBeNull();
  }
});

it("shows a stored session on the school's clock, so rescheduling keeps its time", () => {
  vi.stubEnv("TZ", "America/New_York");
  const storedStart = new Date("2026-03-08T06:00:00.000Z");
  const shown = sessionWallClock(storedStart);

  expect(format(shown, "yyyy-MM-dd h:mm aa")).toBe("2026-03-08 9:00 AM");
  expect(sessionStartAt(shown, format(shown, "h:mm aa"))).toEqual(storedStart);
});
