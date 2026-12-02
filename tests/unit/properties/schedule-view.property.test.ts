// @vitest-environment node
import { parseDate } from "@internationalized/date";
import { expect, it } from "vitest";
import fc from "fast-check";

import { ImplementerRole } from "#/db/enums";
import { parseScheduleView, scheduleSearch, type ScheduleView } from "#/lib/schedule-view";

// fix(schedule): keep the table view's selected day and role in the URL (#995)
// fix(schedule): open the list on phones (#1048). An omitted mode uses the caller's default.
export const commits = [
  "c0db52b0e3a870102ef39233e846c35daf6f6a75",
  "3ad4ee557d4e19e37e5dbd3b31fc27ca65a0d206",
] as const;

const ROLES = [
  ImplementerRole.ADMIN,
  ImplementerRole.HUB_COORDINATOR,
  ImplementerRole.SUPERVISOR,
  ImplementerRole.FELLOW,
  ImplementerRole.CLINICAL_LEAD,
  ImplementerRole.CLINICAL_TEAM,
  ImplementerRole.OPERATIONS,
] as const;
const MODES = ["day", "week", "month", "list", "table"] as const;
const SPANS = ["day", "week", "month"] as const;
const ZONES = ["UTC", "Africa/Nairobi"] as const;

const calendarDate = fc
  .record({
    year: fc.integer({ min: 2020, max: 2032 }),
    month: fc.integer({ min: 1, max: 12 }),
    day: fc.integer({ min: 1, max: 28 }),
  })
  .map(({ year, month, day }) =>
    parseDate(`${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`),
  );

function modesFor(role: (typeof ROLES)[number]) {
  return role === ImplementerRole.HUB_COORDINATOR
    ? MODES
    : (["day", "week", "month", "list"] as const);
}

function params(query: string) {
  const search = new URLSearchParams(query);
  return (name: string) => search.get(name);
}

it("keeps an allowed mode, otherwise the caller's default, and round-trips the table day and role", () => {
  fc.assert(
    fc.property(
      fc.constantFrom(...ROLES),
      fc.constantFrom(...MODES),
      fc.constantFrom(...MODES),
      fc.constantFrom(...SPANS),
      fc.constantFrom("fellows", "supervisors", "bogus"),
      fc.constantFrom(...ZONES),
      calendarDate,
      (role, requested, defaultMode, span, attendanceRole, zone, date) => {
        const allowed: readonly string[] = modesFor(role);
        const query = `mode=${requested}&span=${span}&role=${attendanceRole}&date=${date.toString()}`;
        const view = parseScheduleView(params(query), role, zone, defaultMode);
        expect(view.mode).toBe(allowed.includes(requested) ? requested : defaultMode);
        if (view.mode === "list") {
          expect(view.span).toBe(span);
        } else if (view.mode === "table") {
          expect(view.span).toBe("week");
        } else {
          expect(view.span).toBe(view.mode);
        }
        expect(view.attendanceRole).toBe(
          view.mode === "table" && attendanceRole === "fellows" ? "fellows" : "supervisors",
        );
        expect(view.date.toString()).toBe(date.toString());

        const omitted = parseScheduleView(params(""), role, zone, defaultMode);
        expect(omitted.mode).toBe(defaultMode);
      },
    ),
  );
});

it("round-trips a schedule view the URL is able to store", () => {
  const stored: fc.Arbitrary<ScheduleView> = fc
    .record({
      mode: fc.constantFrom(...MODES),
      date: calendarDate,
      span: fc.constantFrom(...SPANS),
      attendanceRole: fc.constantFrom("supervisors" as const, "fellows" as const),
    })
    .map((view) => {
      if (view.mode === "table") return { ...view, span: "week" as const };
      if (view.mode === "list") return { ...view, attendanceRole: "supervisors" as const };
      return { ...view, span: view.mode, attendanceRole: "supervisors" as const };
    });

  fc.assert(
    fc.property(stored, (view) => {
      const again = parseScheduleView(
        params(scheduleSearch(view)),
        ImplementerRole.HUB_COORDINATOR,
        "UTC",
      );
      expect(again).toEqual(view);
    }),
  );
});
