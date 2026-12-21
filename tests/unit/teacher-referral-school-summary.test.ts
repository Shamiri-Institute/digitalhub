import { describe, expect, it } from "vitest";

import { enumValues, TeacherReferralStatus } from "#/db/enums";
import {
  deadlineMet,
  type SummaryFacts,
  schoolSummary,
} from "#/lib/teacher-referrals/school-summary";

const NOW = new Date("2026-12-18T12:00:00Z");
const hoursAgo = (h: number) => new Date(NOW.getTime() - h * 3600_000);
const HOURS: Record<SummaryFacts["urgency"], number> = {
  EMERGENCY: 1,
  URGENT: 72,
  PRIORITY: 168,
  ROUTINE: 720,
};

/** A referral sent `sent` hours ago, first seen `seen` hours ago (or not yet). */
function referral(
  values: Partial<SummaryFacts> & { sent?: number; seen?: number } = {},
): SummaryFacts {
  const { sent, seen, ...rest } = values;
  const urgency = rest.urgency ?? "URGENT";
  const submittedAt = sent === undefined ? null : hoursAgo(sent);
  return {
    origin: "TEACHER",
    status: "SUBMITTED",
    closureOutcome: null,
    urgency,
    submittedAt,
    dueAt: submittedAt && new Date(submittedAt.getTime() + HOURS[urgency] * 3600_000),
    firstSeenAt: seen === undefined ? null : hoursAgo(seen),
    infoRequestedAt: null,
    closedAt: null,
    ...rest,
  };
}

describe("schoolSummary", () => {
  it("has nothing to measure before any referral", () => {
    expect(schoolSummary([], NOW)).toEqual({
      total: 0,
      startedBySchool: 0,
      byStage: [
        { key: "WAITING_ON_SCHOOL", count: 0 },
        { key: "GOING_ON_THEIR_OWN", count: 0 },
        { key: "WITH_CLINICAL_TEAM", count: 0 },
        { key: "APPOINTMENT_SET", count: 0 },
        { key: "MISSED_VISIT", count: 0 },
        { key: "SEEN", count: 0 },
        { key: "CARE_COMPLETED", count: 0 },
        { key: "CLOSED", count: 0 },
      ],
      byUrgency: [
        { key: "EMERGENCY", count: 0 },
        { key: "URGENT", count: 0 },
        { key: "PRIORITY", count: 0 },
        { key: "ROUTINE", count: 0 },
      ],
      seenOnTimePercent: null,
      averageDaysToFirstVisit: null,
    });
  });

  it("puts every status the school counts in exactly one stage", () => {
    const rows = enumValues(TeacherReferralStatus).map((status) => referral({ status }));
    const summary = schoolSummary(rows, NOW);
    // A brief the teacher has not confirmed is not the school's yet.
    expect(summary.byStage.reduce((sum, s) => sum + s.count, 0)).toBe(rows.length - 1);
    expect(Object.fromEntries(summary.byStage.map((s) => [s.key, s.count]))).toEqual({
      WAITING_ON_SCHOOL: 2,
      GOING_ON_THEIR_OWN: 1,
      WITH_CLINICAL_TEAM: 3,
      APPOINTMENT_SET: 1,
      MISSED_VISIT: 1,
      SEEN: 3,
      CARE_COMPLETED: 1,
      CLOSED: 1,
    });
  });

  it("leaves out briefs the teacher has not confirmed and briefs Shamiri withdrew", () => {
    const summary = schoolSummary(
      [
        referral({ origin: "CLINICAL_LEAD", status: "BRIEF_SENT" }),
        referral({ origin: "CLINICAL_LEAD", status: "CLOSED", closureOutcome: "BRIEF_WITHDRAWN" }),
        referral({ origin: "CLINICAL_LEAD", status: "CLOSED", closureOutcome: "FAMILY_DECLINED" }),
        referral({ status: "SUBMITTED" }),
      ],
      NOW,
    );
    expect(summary.total).toBe(2);
    expect(summary.startedBySchool).toBe(1);
    expect(summary.byStage.find((s) => s.key === "CLOSED")?.count).toBe(1);
  });

  it("counts a referral still not seen past its deadline as late", () => {
    const summary = schoolSummary(
      [
        // Seen two days after sending, within 72 hours.
        referral({ status: "CLOSED", sent: 200, seen: 152 }),
        // A priority referral seen after eight days, a day late.
        referral({ status: "SEEN", urgency: "PRIORITY", sent: 400, seen: 208 }),
        // An emergency sent three hours ago and still not seen.
        referral({ urgency: "EMERGENCY", sent: 3 }),
        // Not yet due: it does not count either way.
        referral({ sent: 10 }),
        // Never sent to the clinical team, so no deadline.
        referral({ status: "SELF_NAVIGATING", origin: "CLINICAL_LEAD" }),
      ],
      NOW,
    );
    expect(summary).toMatchObject({
      total: 5,
      startedBySchool: 4,
      seenOnTimePercent: 33,
      averageDaysToFirstVisit: 5,
    });
    expect(summary.byUrgency).toEqual([
      { key: "EMERGENCY", count: 1 },
      { key: "URGENT", count: 3 },
      { key: "PRIORITY", count: 1 },
      { key: "ROUTINE", count: 0 },
    ]);
  });

  it("judges a referral not seen when its clock stopped", () => {
    const met = (values: Parameters<typeof referral>[0]) => deadlineMet(referral(values), NOW);
    // Asked of the school within the 72 hours: the clock stopped in time, so it is not decided.
    expect(met({ status: "INFO_NEEDED", sent: 500, infoRequestedAt: hoursAgo(480) })).toBeNull();
    // Asked only after the 72 hours had passed: already late.
    expect(met({ status: "INFO_NEEDED", sent: 100, infoRequestedAt: hoursAgo(10) })).toBe(false);
    // Closed without a visit after its deadline: late.
    expect(met({ status: "CLOSED", urgency: "EMERGENCY", sent: 72, closedAt: hoursAgo(2) })).toBe(
      false,
    );
    // Closed without a visit before its deadline, as when the family declined: not counted.
    expect(met({ status: "CLOSED", sent: 30, closedAt: hoursAgo(20) })).toBeNull();
    // Still with the clinical team past its deadline: late.
    expect(met({ status: "ACCEPTED", sent: 80 })).toBe(false);
    // Never sent to the clinical team: no deadline.
    expect(met({ status: "CONSENT_PENDING" })).toBeNull();
  });
});
