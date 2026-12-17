import { describe, expect, it } from "vitest";

import type { TeacherReferralStatus } from "#/db/enums";
import {
  byUrgencyThenNewest,
  followUpDue,
  inTeacherTab,
  needsAction,
  progressStep,
  type TeacherFacts,
  teacherCounts,
  teacherTab,
} from "#/lib/teacher-referrals/teacher-view";

// 10:00 in Nairobi on Tuesday 10 March.
const now = new Date("2026-03-10T07:00:00.000Z");
const hoursFromNow = (hours: number) => new Date(now.getTime() + hours * 3600_000);
const date = (value: string) => new Date(`${value}T00:00:00.000Z`);

function referral(values: Partial<TeacherFacts> = {}): TeacherFacts {
  return {
    status: "SUBMITTED",
    urgency: "PRIORITY",
    dueAt: hoursFromNow(48),
    firstSeenAt: null,
    followUpDate: null,
    lastFollowUpDate: null,
    createdAt: hoursFromNow(-24),
    ...values,
  };
}

describe("what needs the teacher's action", () => {
  it("is every status the teacher holds", () => {
    const holds: TeacherReferralStatus[] = [
      "BRIEF_SENT",
      "CONSENT_PENDING",
      "INFO_NEEDED",
      "DID_NOT_ATTEND",
      "CARE_COMPLETED",
    ];
    for (const status of holds) {
      expect(needsAction(referral({ status, dueAt: null }), now), status).toBe(true);
    }
    for (const status of ["SUBMITTED", "ACCEPTED", "SEEN", "CLOSED"] as const) {
      expect(needsAction(referral({ status, dueAt: null }), now), status).toBe(false);
    }
  });

  it("includes a follow-up due within two days, in Kenya's calendar", () => {
    const seen = { status: "SEEN", firstSeenAt: hoursFromNow(-30) } as const;
    expect(followUpDue(referral({ ...seen, followUpDate: date("2026-03-12") }), now)).toBe(true);
    expect(followUpDue(referral({ ...seen, followUpDate: date("2026-03-01") }), now)).toBe(true);
    expect(followUpDue(referral({ ...seen, followUpDate: date("2026-03-13") }), now)).toBe(false);
    // 00:30 on the 11th in Nairobi is still the 10th in UTC: the 13th is two days away in Kenya.
    expect(
      followUpDue(
        referral({ ...seen, followUpDate: date("2026-03-13") }),
        new Date("2026-03-10T21:30:00.000Z"),
      ),
    ).toBe(true);
    // A follow-up logged once the reminder shows, two days before the date, clears it; an older
    // one does not.
    const logged = (on: string) =>
      followUpDue(
        referral({ ...seen, followUpDate: date("2026-03-09"), lastFollowUpDate: date(on) }),
        now,
      );
    expect(logged("2026-03-09")).toBe(false);
    expect(logged("2026-03-07")).toBe(false);
    expect(logged("2026-03-06")).toBe(true);
    // Nothing to follow up before a visit is booked.
    expect(followUpDue(referral({ followUpDate: date("2026-03-11") }), now)).toBe(false);
    expect(
      followUpDue(referral({ status: "SELF_NAVIGATING", followUpDate: date("2026-03-11") }), now),
    ).toBe(true);
  });

  it("leaves a referral past its deadline to the clinical team", () => {
    for (const status of ["SUBMITTED", "ACCEPTED", "FACILITY_ASSIGNED"] as const) {
      expect(needsAction(referral({ status, dueAt: hoursFromNow(-1) }), now), status).toBe(false);
    }
  });
});

describe("the teacher's lists", () => {
  it("puts each referral in its tabs", () => {
    const tabs = (r: TeacherFacts) =>
      (["action", "progress", "closed", "all"] as const).filter((tab) => inTeacherTab(tab, r, now));
    expect(tabs(referral({ status: "INFO_NEEDED" }))).toEqual(["action", "all"]);
    expect(tabs(referral({ status: "ACCEPTED" }))).toEqual(["progress", "all"]);
    expect(tabs(referral({ status: "ACCEPTED", dueAt: hoursFromNow(-1) }))).toEqual([
      "progress",
      "all",
    ]);
    expect(tabs(referral({ status: "CLOSED", dueAt: null }))).toEqual(["closed", "all"]);
    expect(teacherTab()).toBe("action");
    expect(teacherTab("closed")).toBe("closed");
    expect(teacherTab("nonsense")).toBe("action");
    expect(teacherTab("__proto__")).toBe("action");
    expect(teacherTab("toString")).toBe("action");
  });

  it("sorts by urgency, then the newest first", () => {
    const rows = [
      referral({ urgency: "ROUTINE", createdAt: hoursFromNow(-1) }),
      referral({ urgency: "URGENT", createdAt: hoursFromNow(-30) }),
      referral({ urgency: "URGENT", createdAt: hoursFromNow(-2) }),
      referral({ urgency: "EMERGENCY", createdAt: hoursFromNow(-50) }),
    ];
    expect(
      rows.toSorted(byUrgencyThenNewest).map((r) => [r.urgency, r.createdAt.toISOString()]),
    ).toEqual([
      ["EMERGENCY", "2026-03-08T05:00:00.000Z"],
      ["URGENT", "2026-03-10T05:00:00.000Z"],
      ["URGENT", "2026-03-09T01:00:00.000Z"],
      ["ROUTINE", "2026-03-10T06:00:00.000Z"],
    ]);
  });

  it("counts action, open, late and closed referrals", () => {
    const rows = [
      referral({ status: "BRIEF_SENT", dueAt: null }),
      referral({ status: "CONSENT_PENDING", dueAt: null }),
      referral({ status: "ACCEPTED", dueAt: hoursFromNow(-3) }),
      referral({ status: "APPOINTMENT_SET" }),
      referral({ status: "CLOSED", dueAt: null }),
    ];
    expect(teacherCounts(rows, now)).toEqual({ action: 2, open: 3, overdue: 1, closed: 1 });
  });
});

describe("the progress steps", () => {
  it("places each status on the steps", () => {
    expect(
      (
        [
          "CONSENT_PENDING",
          "SUBMITTED",
          "INFO_NEEDED",
          "ACCEPTED",
          "FACILITY_ASSIGNED",
          "DID_NOT_ATTEND",
          "IN_CARE",
          "CARE_COMPLETED",
          "CLOSED",
        ] as const
      ).map((status) => [status, progressStep(status)]),
    ).toEqual([
      ["CONSENT_PENDING", -1],
      ["SUBMITTED", 0],
      ["INFO_NEEDED", 0],
      ["ACCEPTED", 1],
      ["FACILITY_ASSIGNED", 2],
      ["DID_NOT_ATTEND", 3],
      ["IN_CARE", 4],
      ["CARE_COMPLETED", 4],
      ["CLOSED", 5],
    ]);
  });
});
