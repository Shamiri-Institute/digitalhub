import { subDays, subMinutes, subMonths, subSeconds } from "date-fns";
import { describe, expect, it } from "vitest";

import { shortTimeAgo } from "#/lib/notification-display";

describe("shortTimeAgo", () => {
  it("abbreviates the unit and calls the first minute now", () => {
    expect(shortTimeAgo(subSeconds(new Date(), 20))).toBe("now");
    expect(shortTimeAgo(subMinutes(new Date(), 4))).toBe("4m");
    expect(shortTimeAgo(subDays(new Date(), 2))).toBe("2d");
    expect(shortTimeAgo(subMonths(new Date(), 5))).toBe("5mo");
  });
});
