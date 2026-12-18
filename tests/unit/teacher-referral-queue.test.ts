import { afterEach, describe, expect, it, vi } from "vitest";

import {
  byUrgencyThenDeadline,
  inTab,
  isOpenEmergency,
  isOverdue,
  notYetSeen,
  QUEUE_TABS,
  type QueueFacts,
  type QueueTab,
  type QueueTrack,
  queueCounts,
  queueTab,
  suggestedAppointment,
  updatedByTeacher,
} from "#/lib/teacher-referrals/queue";

const now = new Date("2026-03-10T09:00:00.000Z");
const hoursFromNow = (hours: number) => new Date(now.getTime() + hours * 3600_000);

function referral(values: Partial<QueueFacts> = {}): QueueFacts {
  return {
    status: "SUBMITTED",
    urgency: "PRIORITY",
    dueAt: hoursFromNow(24),
    firstSeenAt: null,
    appointmentAt: null,
    lastTeacherUpdateAt: null,
    lastClinicalTeamAt: null,
    lastClinicalTeamStepAt: null,
    lastEmergencyReportAt: null,
    ...values,
  };
}

describe("the clinical team's queue", () => {
  it("puts each referral in one stage tab, and all but those going on their own in All", () => {
    const tabsOf = (status: QueueFacts["status"], track: QueueTrack) =>
      (Object.keys(QUEUE_TABS) as QueueTab[]).filter((tab) => inTab(tab, { status, track }));
    expect(tabsOf("SUBMITTED", "SENT")).toEqual(["new", "all"]);
    expect(tabsOf("INFO_NEEDED", "SENT")).toEqual(["coordinating", "all"]);
    expect(tabsOf("DID_NOT_ATTEND", "SENT")).toEqual(["care", "all"]);
    expect(tabsOf("CLOSED", "SENT")).toEqual(["completed", "all"]);
    expect(tabsOf("CONSENT_PENDING", "CONSENT")).toEqual(["consent", "all"]);
    expect(tabsOf("CLOSED", "CONSENT")).toEqual(["completed", "all"]);
    expect(tabsOf("SELF_NAVIGATING", "SELF")).toEqual(["selfNavigating"]);
    expect(tabsOf("CLOSED", "SELF")).toEqual(["selfNavigating"]);
    expect(queueTab("nonsense")).toBe("new");
    expect(queueTab("__proto__")).toBe("new");
    expect(queueTab("toString")).toBe("new");
    expect(queueTab("care")).toBe("care");
  });

  it("sorts by urgency, then by the nearest deadline", () => {
    const rows = [
      referral({ urgency: "ROUTINE", dueAt: hoursFromNow(1) }),
      referral({ urgency: "URGENT", dueAt: hoursFromNow(30) }),
      referral({ urgency: "URGENT", dueAt: hoursFromNow(5) }),
      referral({ urgency: "URGENT", dueAt: null }),
      referral({ urgency: "EMERGENCY", dueAt: hoursFromNow(1) }),
    ];
    expect(
      rows.toSorted(byUrgencyThenDeadline).map((r) => [r.urgency, r.dueAt?.toISOString() ?? null]),
    ).toEqual([
      ["EMERGENCY", "2026-03-10T10:00:00.000Z"],
      ["URGENT", "2026-03-10T14:00:00.000Z"],
      ["URGENT", "2026-03-11T15:00:00.000Z"],
      ["URGENT", null],
      ["ROUTINE", "2026-03-10T10:00:00.000Z"],
    ]);
  });

  it("counts a referral as past its deadline only while it waits on the clinical team", () => {
    const late = hoursFromNow(-1);
    expect(isOverdue(referral({ dueAt: late }), now)).toBe(true);
    expect(isOverdue(referral({ dueAt: late, status: "INFO_NEEDED" }), now)).toBe(false);
    expect(isOverdue(referral({ dueAt: late, status: "CLOSED" }), now)).toBe(false);
    expect(isOverdue(referral({ dueAt: late, firstSeenAt: late, status: "SEEN" }), now)).toBe(
      false,
    );
    expect(isOverdue(referral({ dueAt: hoursFromNow(1) }), now)).toBe(false);
  });

  it("waits on the clinical team only for a referral it was sent", () => {
    expect(notYetSeen(referral())).toBe(true);
    expect(notYetSeen(referral({ status: "CONSENT_PENDING", dueAt: null }))).toBe(false);
    expect(notYetSeen(referral({ status: "SELF_NAVIGATING", dueAt: null }))).toBe(false);
    expect(notYetSeen(referral({ status: "BRIEF_SENT", dueAt: null }))).toBe(false);
  });

  it("counts new, unseen emergency or urgent, late, teacher updates and this week's appointments", () => {
    const rows = [
      referral({ urgency: "EMERGENCY", dueAt: hoursFromNow(-2) }),
      referral({ urgency: "URGENT", status: "ACCEPTED" }),
      referral({ urgency: "URGENT", status: "SEEN", firstSeenAt: hoursFromNow(-5) }),
      referral({ status: "APPOINTMENT_SET", appointmentAt: hoursFromNow(48) }),
      referral({ status: "APPOINTMENT_SET", appointmentAt: hoursFromNow(24 * 8) }),
      referral({ status: "APPOINTMENT_SET", appointmentAt: hoursFromNow(-3) }),
      referral({ urgency: "EMERGENCY", status: "CLOSED", dueAt: hoursFromNow(-9) }),
      // The teacher raised a concern on a completed referral; an older update was answered.
      referral({ status: "CARE_COMPLETED", lastTeacherUpdateAt: hoursFromNow(-1) }),
      referral({
        status: "IN_CARE",
        firstSeenAt: hoursFromNow(-50),
        lastTeacherUpdateAt: hoursFromNow(-3),
        lastClinicalTeamAt: hoursFromNow(-2),
      }),
      referral({ status: "CLOSED", lastTeacherUpdateAt: hoursFromNow(-1) }),
      // Waiting on consent: not new, not waiting on the team, no deadline.
      referral({ urgency: "URGENT", status: "CONSENT_PENDING", dueAt: null }),
    ];
    expect(queueCounts(rows, now)).toEqual({
      new: 1,
      emergencyOrUrgent: 2,
      overdue: 1,
      teacherUpdates: 1,
      appointmentsThisWeek: 1,
    });
    expect(rows.filter(isOpenEmergency)).toHaveLength(1);
  });

  it("counts an emergency reported after the first visit, as the banner lists it", () => {
    const seenAgain = referral({
      status: "IN_CARE",
      urgency: "EMERGENCY",
      firstSeenAt: hoursFromNow(-48),
      lastEmergencyReportAt: hoursFromNow(-1),
    });
    const seenUrgent = referral({
      status: "IN_CARE",
      urgency: "URGENT",
      firstSeenAt: hoursFromNow(-48),
    });
    expect(queueCounts([seenAgain, seenUrgent], now).emergencyOrUrgent).toBe(1);
  });

  it("keeps an emergency reported after the first visit open until the clinical team acts", () => {
    const inCare = (values: Partial<QueueFacts>) =>
      referral({
        status: "IN_CARE",
        urgency: "EMERGENCY",
        firstSeenAt: hoursFromNow(-48),
        ...values,
      });
    expect(isOpenEmergency(inCare({}))).toBe(false);
    expect(isOpenEmergency(inCare({ lastEmergencyReportAt: hoursFromNow(-1) }))).toBe(true);
    expect(
      isOpenEmergency(
        inCare({
          lastEmergencyReportAt: hoursFromNow(-2),
          lastClinicalTeamStepAt: hoursFromNow(-1),
        }),
      ),
    ).toBe(false);
    // A note only the clinical team reads tells the school nothing.
    expect(
      isOpenEmergency(
        inCare({ lastEmergencyReportAt: hoursFromNow(-2), lastClinicalTeamAt: hoursFromNow(-1) }),
      ),
    ).toBe(true);
    expect(
      isOpenEmergency(inCare({ status: "CLOSED", lastEmergencyReportAt: hoursFromNow(-1) })),
    ).toBe(false);
  });

  it("flags a referral the teacher updated after the clinical team last acted", () => {
    expect(updatedByTeacher(referral({ lastTeacherUpdateAt: hoursFromNow(-1) }))).toBe(true);
    expect(
      updatedByTeacher(
        referral({ lastTeacherUpdateAt: hoursFromNow(-1), lastClinicalTeamAt: hoursFromNow(-2) }),
      ),
    ).toBe(true);
    expect(
      updatedByTeacher(
        referral({ lastTeacherUpdateAt: hoursFromNow(-2), lastClinicalTeamAt: hoursFromNow(-1) }),
      ),
    ).toBe(false);
    expect(updatedByTeacher(referral())).toBe(false);
  });
});

describe("suggestedAppointment", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("suggests 10:00 on the day the urgency allows, never a time already past", () => {
    vi.stubEnv("TZ", "Africa/Nairobi");
    const morning = new Date("2026-03-10T05:00:00.000Z"); // 08:00 in Nairobi
    const afternoon = new Date("2026-03-10T11:20:00.000Z"); // 14:20
    const lateNight = new Date("2026-03-10T20:30:00.000Z"); // 23:30
    expect(suggestedAppointment("EMERGENCY", morning)).toBe("2026-03-10T10:00");
    expect(suggestedAppointment("EMERGENCY", afternoon)).toBe("2026-03-10T15:00");
    expect(suggestedAppointment("EMERGENCY", lateNight)).toBe("2026-03-11T00:00");
    expect(suggestedAppointment("URGENT", afternoon)).toBe("2026-03-11T10:00");
    expect(suggestedAppointment("PRIORITY", afternoon)).toBe("2026-03-13T10:00");
    expect(suggestedAppointment("ROUTINE", afternoon)).toBe("2026-03-17T10:00");
  });
});
