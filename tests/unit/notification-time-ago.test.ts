import { expect, it } from "vitest";

import { timeAgo } from "#/lib/notifications/time-ago";

const now = new Date(2026, 11, 17, 12, 0);
const ago = (ms: number) => timeAgo(new Date(now.getTime() - ms), now);
const minutes = (n: number) => n * 60_000;

it("steps up a unit at each boundary, short and long agreeing", () => {
  expect(ago(minutes(0.5))).toEqual({ short: "now", long: "just now" });
  expect(ago(minutes(1))).toEqual({ short: "1m", long: "1 minute ago" });
  expect(ago(minutes(59.9))).toEqual({ short: "59m", long: "59 minutes ago" });
  expect(ago(minutes(60))).toEqual({ short: "1h", long: "1 hour ago" });
  expect(ago(minutes(24 * 60 - 1))).toEqual({ short: "23h", long: "23 hours ago" });
  expect(ago(minutes(24 * 60))).toEqual({ short: "1d", long: "1 day ago" });
  expect(ago(minutes(7 * 24 * 60 - 1))).toEqual({ short: "6d", long: "6 days ago" });
  expect(ago(minutes(7 * 24 * 60))).toEqual({ short: "1w", long: "1 week ago" });
  expect(ago(minutes(8 * 7 * 24 * 60 - 1))).toEqual({ short: "7w", long: "7 weeks ago" });
});

it("gives a date past eight weeks, with the year once it isn't this year", () => {
  expect(timeAgo(new Date(2026, 9, 10), now)).toEqual({ short: "10 Oct", long: "on 10 Oct" });
  expect(timeAgo(new Date(2025, 11, 10), now)).toEqual({
    short: "10 Dec 2025",
    long: "on 10 Dec 2025",
  });
});

it("reads a time ahead of the clock as now", () => {
  expect(ago(-minutes(3))).toEqual({ short: "now", long: "just now" });
});
