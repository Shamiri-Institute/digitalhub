import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { enumValues, TeacherReferralStatus } from "#/db/enums";
import {
  CloseReferralSchema,
  LogFollowUpSchema,
  RecordConsentSchema,
  RequestSupportSchema,
} from "#/lib/actions/teacher/referral-schemas";
import {
  closingOutcomes,
  everSeen,
  waitingAfterReopen,
  escalation,
  teacherActions,
} from "#/lib/teacher-referrals/follow-through";
import type { TeacherReferralEventType } from "#/db/enums";
import { describeEvent } from "#/lib/teacher-referrals/timeline";
import { canTransition } from "#/lib/teacher-referrals/transitions";

const issues = (result: { success: boolean; error?: { issues: { message: string }[] } }) =>
  result.error?.issues.map((issue) => issue.message) ?? [];

describe("what a teacher can do on a referral", () => {
  it("offers the next step first, then the rest, and nothing once closed", () => {
    expect(teacherActions("CONSENT_PENDING")).toEqual(["consent", "close"]);
    expect(teacherActions("INFO_NEEDED")).toEqual(["reply", "close", "support"]);
    expect(teacherActions("DID_NOT_ATTEND")).toEqual(["rebook", "close", "support"]);
    expect(teacherActions("APPOINTMENT_SET")).toEqual(["followUp", "support"]);
    expect(teacherActions("SEEN")).toEqual(["followUp", "support"]);
    expect(teacherActions("CARE_COMPLETED")).toEqual(["close", "followUp", "support"]);
    expect(teacherActions("SELF_NAVIGATING")).toEqual(["followUp", "close"]);
    // Never sent to the clinical team, so a support request would reach nobody.
    expect(teacherActions("BRIEF_SENT")).toEqual(["confirmBrief", "close"]);
    expect(teacherActions("SUBMITTED")).toEqual(["support"]);
    expect(teacherActions("ACCEPTED")).toEqual(["support"]);
    expect(teacherActions("CLOSED")).toEqual([]);
  });

  it("closes only where the transition table lets the teacher close", () => {
    for (const status of enumValues(TeacherReferralStatus)) {
      if (closingOutcomes(status).length > 0) {
        expect(canTransition(status, "CLOSED", "TEACHER"), status).toBe(true);
      }
    }
    // A brief is the clinical lead's until the teacher confirms it (ticket 7).
    // A brief no longer needed is the lead's to withdraw, with its own outcome.
    expect(closingOutcomes("BRIEF_SENT")).toEqual(["FAMILY_DECLINED", "STUDENT_LEFT_SCHOOL"]);
    expect(closingOutcomes("SUBMITTED")).toEqual([]);
  });

  it("lets the clinical team close only a referral it was never sent", () => {
    expect(closingOutcomes("CONSENT_PENDING", "CLINICAL_TEAM")).toEqual([
      "FAMILY_DECLINED",
      "STUDENT_LEFT_SCHOOL",
    ]);
    expect(closingOutcomes("SELF_NAVIGATING", "CLINICAL_TEAM")).toEqual([
      "SEEN_SELF_NAVIGATING",
      "CONTINUING_CARE_PRIVATELY",
      "FAMILY_DECLINED",
      "STUDENT_LEFT_SCHOOL",
    ]);
    // A referral it works ends through its stages and the school's follow-up.
    for (const status of [
      "SUBMITTED",
      "INFO_NEEDED",
      "DID_NOT_ATTEND",
      "CARE_COMPLETED",
    ] as const) {
      expect(closingOutcomes(status, "CLINICAL_TEAM"), status).toEqual([]);
    }
    // Reopened by an emergency after care was completed: the team closes it with how care ended.
    const afterCare = [
      "CARE_COMPLETED",
      "CONTINUING_CARE_PRIVATELY",
      "REFERRED_ONWARD_ATTENDING",
      "STUDENT_LEFT_SCHOOL",
    ];
    for (const status of ["SUBMITTED", "INFO_NEEDED", "ACCEPTED", "DID_NOT_ATTEND"] as const) {
      expect(closingOutcomes(status, "CLINICAL_TEAM", true), status).toEqual(afterCare);
    }
    expect(closingOutcomes("CLOSED", "CLINICAL_TEAM", true)).toEqual([]);
    // Never sent, so the rule allows it; the clinical team does not see a brief before it is sent.
    expect(closingOutcomes("BRIEF_SENT", "CLINICAL_TEAM")).toEqual([
      "FAMILY_DECLINED",
      "STUDENT_LEFT_SCHOOL",
    ]);
  });

  it("closes a stalled referral only as declined or left, and a completed one in care", () => {
    expect(closingOutcomes("CONSENT_PENDING")).toEqual(["FAMILY_DECLINED", "STUDENT_LEFT_SCHOOL"]);
    expect(closingOutcomes("DID_NOT_ATTEND")).toEqual(["FAMILY_DECLINED", "STUDENT_LEFT_SCHOOL"]);
    expect(closingOutcomes("CARE_COMPLETED")).toEqual([
      "CARE_COMPLETED",
      "CONTINUING_CARE_PRIVATELY",
      "REFERRED_ONWARD_ATTENDING",
      "STUDENT_LEFT_SCHOOL",
    ]);
    expect(closingOutcomes("SELF_NAVIGATING")).toContain("SEEN_SELF_NAVIGATING");
  });
});

describe("recording consent", () => {
  const consent = {
    parentConsent: "WRITTEN",
    consentWitness: null,
    studentAssent: true,
    reportedToPrincipal: false,
    shaStatus: "REGISTERED",
  } as const;

  it("needs a witness by phone, the student's agreement, and a report when the parent may harm", () => {
    expect(
      issues(RecordConsentSchema.safeParse({ ...consent, parentConsent: "PHONE_WITNESSED" })),
    ).toEqual(["Add the name of the witness to the phone consent."]);
    expect(issues(RecordConsentSchema.safeParse({ ...consent, studentAssent: false }))).toEqual([
      "Explain the referral to the student and record their agreement.",
    ]);
    expect(
      issues(RecordConsentSchema.safeParse({ ...consent, parentConsent: "PARENT_MAY_HARM" })),
    ).toEqual(["Tell the principal or the Children's Officer today, then tick this."]);
  });

  it("does not take a refusal as consent", () => {
    expect(RecordConsentSchema.safeParse({ ...consent, parentConsent: "NOT_YET" }).success).toBe(
      false,
    );
  });

  it("drops answers that no longer apply, and parses its own output again", () => {
    const parsed = RecordConsentSchema.parse({
      ...consent,
      consentWitness: "Deputy principal",
      reportedToPrincipal: true,
    });
    expect(parsed).toEqual({ ...consent, consentWitness: null, reportedToPrincipal: false });
    expect(RecordConsentSchema.parse(parsed)).toEqual(parsed);
  });
});

describe("logging a follow-up", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    // 01:00 on 10 March in Nairobi, still 9 March in UTC.
    vi.setSystemTime(new Date("2026-03-09T22:00:00.000Z"));
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  const followUp = {
    type: "CHECK_IN",
    date: "2026-03-10",
    stillInCare: "YES",
    seenAtFacility: null,
    schoolAttendance: "PARTLY",
    studentRating: "3",
    note: null,
    worried: false,
    nextFollowUpDate: "2026-03-24",
  } as const;

  it("takes today in Kenya, and parses its own output again", () => {
    const parsed = LogFollowUpSchema.parse(followUp);
    expect(parsed).toEqual(followUp);
    expect(LogFollowUpSchema.parse(parsed)).toEqual(parsed);
  });

  it("refuses a future date and a next date that is not after today", () => {
    expect(issues(LogFollowUpSchema.safeParse({ ...followUp, date: "2026-03-11" }))).toEqual([
      "The follow-up date is in the future.",
    ]);
    expect(
      issues(LogFollowUpSchema.safeParse({ ...followUp, nextFollowUpDate: "2026-03-10" })),
    ).toEqual(["Choose a date after today, or leave it empty."]);
    expect(LogFollowUpSchema.safeParse({ ...followUp, nextFollowUpDate: null }).success).toBe(true);
  });

  it("asks what worries the teacher before alerting the clinical team", () => {
    expect(issues(LogFollowUpSchema.safeParse({ ...followUp, worried: true }))).toEqual([
      "Say what worries you, so the clinical team can act.",
    ]);
    expect(
      LogFollowUpSchema.safeParse({ ...followUp, worried: true, note: "Stopped eating again." })
        .success,
    ).toBe(true);
  });
});

describe("closing and asking for support", () => {
  it("needs the teacher to confirm the outcome is recorded", () => {
    const close = {
      outcome: "CARE_COMPLETED",
      schoolAttendance: null,
      studentRating: null,
      note: null,
    } as const;
    expect(issues(CloseReferralSchema.safeParse({ ...close, confirmed: false }))).toEqual([
      "Confirm the outcome is recorded and the student knows they can come back.",
    ]);
    expect(CloseReferralSchema.safeParse({ ...close, confirmed: true }).success).toBe(true);
  });

  it("needs a reason from the list and a note", () => {
    expect(issues(RequestSupportSchema.safeParse({ reason: "toString", note: "Help" }))).toEqual([
      "Choose why you need Shamiri's help.",
    ]);
    expect(issues(RequestSupportSchema.safeParse({ reason: "STUCK", note: " " }))).toEqual([
      "Say what is happening.",
    ]);
  });
});

describe("an emergency for a student with an open referral", () => {
  it("sends a referral waiting on the teacher, flags one the clinical team holds", () => {
    const byStatus = Object.fromEntries(
      enumValues(TeacherReferralStatus).map((status) => [status, escalation(status)]),
    );
    expect(byStatus).toEqual({
      BRIEF_SENT: "SEND",
      CONSENT_PENDING: "SEND",
      SELF_NAVIGATING: "SEND",
      SUBMITTED: "FLAG",
      INFO_NEEDED: "SEND",
      ACCEPTED: "FLAG",
      FACILITY_ASSIGNED: "FLAG",
      APPOINTMENT_SET: "FLAG",
      DID_NOT_ATTEND: "FLAG",
      SEEN: "FLAG",
      IN_CARE: "FLAG",
      REFERRED_ONWARD: "FLAG",
      CARE_COMPLETED: "REOPEN",
      CLOSED: null,
    });
  });

  it("can send every referral it sends or reopens", () => {
    const sent = enumValues(TeacherReferralStatus).filter(
      (s) => escalation(s) === "SEND" || escalation(s) === "REOPEN",
    );
    expect(sent.filter((s) => !canTransition(s, "SUBMITTED", "TEACHER"))).toEqual([]);
  });
});

describe("the timeline", () => {
  const line = (type: TeacherReferralEventType, payload: Record<string, string>) =>
    describeEvent({ type, toStatus: null, payload }, (iso) => iso);

  it("keeps the facility, appointment and care feedback, so a reopened referral still shows them", () => {
    expect(
      line("FACILITY_ASSIGNED", {
        facilityName: "Mathare Clinic",
        how: "Called and sent the referral form.",
        contactPerson: "Nurse Grace",
      }),
    ).toBe(
      "Facility assigned: Mathare Clinic. How: Called and sent the referral form. Contact: Nurse Grace",
    );
    expect(line("FACILITY_ASSIGNED", { facilityName: "Mathare Clinic" })).toBe(
      "Facility assigned: Mathare Clinic",
    );
    expect(
      line("FACILITY_CHANGED", { facilityName: "Kibera Clinic", reason: "Closer to home" }),
    ).toBe("Facility changed: Kibera Clinic. Why: Closer to home");
    expect(
      line("APPOINTMENT_SET", {
        at: "2026-01-05T07:00:00.000Z",
        with: "Nurse Grace",
        bring: "SHA card",
        kind: "SET",
      }),
    ).toBe("Appointment set: 2026-01-05T07:00:00.000Z. With: Nurse Grace. Bring: SHA card");
    expect(
      describeEvent(
        {
          type: "STAGE_UPDATED",
          toStatus: "CARE_COMPLETED",
          payload: {
            referredOnwardTo: null,
            nextStep: "Four sessions completed.",
            schoolSupport: "Check in every two weeks.",
          },
        },
        (iso) => iso,
      ),
    ).toBe(
      "Care completed: Next step: Four sessions completed. School support: Check in every two weeks",
    );
  });

  it("says why a rebooking or support was asked for", () => {
    expect(line("REBOOK_REQUESTED", { reason: "No fare; the bursar will cover it." })).toBe(
      "The school asked for a rebooking: No fare; the bursar will cover it.",
    );
    expect(line("SUPPORT_REQUESTED", { reason: "STUCK", note: "No reply in a week." })).toBe(
      "Asked Shamiri for support: The referral is stuck after two attempts with the clinical team. No reply in a week.",
    );
    expect(line("SUPPORT_REQUESTED", { reason: "__proto__" })).toBe("Asked Shamiri for support");
    expect(line("SUPPORT_REQUESTED", { reason: "__proto__", note: "Ran away." })).toBe(
      "Asked Shamiri for support: Ran away.",
    );
  });

  it("says when the school reported an emergency", () => {
    const describe = (event: Parameters<typeof describeEvent>[0]) =>
      describeEvent(event, (iso) => iso);
    expect(
      describe({ type: "SUBMITTED", toStatus: "SUBMITTED", payload: { escalatedFrom: "ROUTINE" } }),
    ).toBe("Emergency reported and sent to the clinical team");
    expect(
      describe({
        type: "CONCERN_RAISED",
        toStatus: null,
        payload: { escalatedFrom: "URGENT", concern: "Took pills." },
      }),
    ).toBe("The school reported an emergency: Took pills.");
    expect(
      describe({ type: "CONCERN_RAISED", toStatus: null, payload: { concern: "Crying." } }),
    ).toBe("The school raised a concern: Crying.");
  });
});

describe("a referral reopened after care", () => {
  const seen = new Date("2026-01-05T07:00:00Z");

  it("counts the student as seen before, though the new emergency is not yet", () => {
    expect(everSeen({ firstSeenAt: null, reopenedAfterCare: true })).toBe(true);
    expect(everSeen({ firstSeenAt: seen, reopenedAfterCare: false })).toBe(true);
    expect(everSeen({ firstSeenAt: null, reopenedAfterCare: false })).toBe(false);
  });

  it("waits for a visit only until the new episode has one", () => {
    expect(waitingAfterReopen({ firstSeenAt: null, reopenedAfterCare: true })).toBe(true);
    expect(waitingAfterReopen({ firstSeenAt: seen, reopenedAfterCare: true })).toBe(false);
    expect(waitingAfterReopen({ firstSeenAt: null, reopenedAfterCare: false })).toBe(false);
  });
});
