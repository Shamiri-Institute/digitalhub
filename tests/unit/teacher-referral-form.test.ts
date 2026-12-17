// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import {
  initialStatus,
  mustBeEmergency,
  type NewReferralInput,
  NewReferralSchema,
  paperFormTime,
} from "#/lib/teacher-referrals/form";

const routine: NewReferralInput = {
  studentId: "stu_1",
  boarding: null,
  guardianContact: "",
  signs: ["WITHDRAWING"],
  concernNote: "",
  askedAboutSuicide: false,
  urgency: "ROUTINE",
  abuseConcern: false,
  reportedToPrincipal: false,
  sexualAssault72h: false,
  service: "COUNSELLING",
  principalApproved: true,
  studentAssent: true,
  parentConsent: "WRITTEN",
  consentWitness: null,
  shaStatus: "UNKNOWN",
  followUpDate: "2026-03-10",
  escort: null,
  selfNavigating: false,
  selfNavReason: null,
  selfNavAgreed: false,
  enteredFromPaper: false,
  paperDate: null,
};

beforeAll(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-03-05T10:00:00+03:00"));
});
afterAll(() => {
  vi.useRealTimers();
});

function problems(changes: Partial<NewReferralInput>) {
  const result = NewReferralSchema.safeParse({ ...routine, ...changes });
  if (result.success) return {};
  return Object.fromEntries(result.error.issues.map((i) => [String(i.path[0]), i.message]));
}

describe("a teacher's new referral", () => {
  it("accepts a complete routine referral and blanks empty text", () => {
    const parsed = NewReferralSchema.parse(routine);
    expect(parsed.guardianContact).toBeNull();
    expect(initialStatus(parsed)).toBe("SUBMITTED");
  });

  it("needs something noticed", () => {
    expect(problems({ signs: [], concernNote: "  " })).toEqual({
      concernNote: "Tick what you noticed or describe it in your own words.",
    });
    expect(problems({ signs: [], concernNote: "Sits alone at lunch" })).toEqual({});
  });

  it("makes a danger sign or a recent sexual assault an Emergency", () => {
    expect(mustBeEmergency({ signs: ["HOPELESSNESS"], sexualAssault72h: false })).toBe(false);
    expect(mustBeEmergency({ signs: ["PLAN_OR_MEANS"], sexualAssault72h: false })).toBe(true);
    expect(mustBeEmergency({ signs: [], sexualAssault72h: true })).toBe(true);
    expect(problems({ signs: ["WANTS_TO_DIE"] })).toEqual({
      urgency: "A danger sign or a recent sexual assault makes this an Emergency.",
    });
  });

  it("sends a recent sexual assault to GBV care as a child protection case", () => {
    expect(problems({ urgency: "EMERGENCY", sexualAssault72h: true, abuseConcern: true })).toEqual({
      service: "After a sexual assault, the service is GBV and post-rape care.",
    });
    expect(
      problems({
        urgency: "EMERGENCY",
        sexualAssault72h: true,
        service: "GBV_POST_RAPE_CARE",
      }),
    ).toEqual({ abuseConcern: "Tick the child protection box for a sexual assault." });
  });

  it("needs abuse reported, the principal's approval and the student's assent, except in an emergency", () => {
    const missing = {
      abuseConcern: true,
      reportedToPrincipal: false,
      principalApproved: false,
      studentAssent: false,
    };
    expect(problems(missing)).toEqual({
      reportedToPrincipal: "Tell the principal or the Children's Officer today, then tick this.",
      principalApproved: "Confirm the principal has approved, or will be told today.",
      studentAssent: "Explain the referral to the student and record their agreement.",
    });
    expect(problems({ ...missing, urgency: "EMERGENCY" })).toEqual({});
  });

  it("asks no assent while consent is not in yet, and saves it as consent pending", () => {
    const pending = NewReferralSchema.parse({
      ...routine,
      parentConsent: "NOT_YET",
      studentAssent: false,
    });
    expect(initialStatus(pending)).toBe("CONSENT_PENDING");
    expect(initialStatus({ ...pending, urgency: "EMERGENCY" })).toBe("SUBMITTED");
    expect(initialStatus({ ...pending, abuseConcern: true })).toBe("SUBMITTED");
  });

  it("needs a witness for phone consent, and child protection when the parent may harm", () => {
    expect(problems({ parentConsent: "PHONE_WITNESSED", consentWitness: " " })).toEqual({
      consentWitness: "Add the name of the witness to the phone consent.",
    });
    expect(problems({ parentConsent: "PARENT_MAY_HARM" })).toEqual({
      abuseConcern: "Tick the child protection box when the parent may be the cause of harm.",
    });
  });

  it("lets a student go on their own once agreed, but never in an emergency", () => {
    expect(problems({ selfNavigating: true })).toEqual({
      selfNavAgreed: "Agree it with the student first.",
    });
    const own = NewReferralSchema.parse({ ...routine, selfNavigating: true, selfNavAgreed: true });
    expect(initialStatus(own)).toBe("SELF_NAVIGATING");
    expect(
      problems({
        selfNavigating: true,
        selfNavAgreed: true,
        urgency: "EMERGENCY",
        signs: [],
        concernNote: "x",
      }),
    ).toEqual({
      selfNavigating: "An emergency cannot be left to the student. Send it to the clinical team.",
    });
  });

  it("makes abuse happening now a child protection case, never left to the student", () => {
    const now: Partial<NewReferralInput> = { urgency: "EMERGENCY", signs: ["UNSAFE_AT_HOME"] };
    expect(problems(now)).toEqual({
      abuseConcern: "Tick the child protection box when abuse is happening now.",
    });
    expect(problems({ ...now, abuseConcern: true })).toEqual({});
    expect(
      problems({
        abuseConcern: true,
        reportedToPrincipal: true,
        selfNavigating: true,
        selfNavAgreed: true,
      }),
    ).toEqual({
      selfNavigating:
        "A child protection case cannot be left to the student. Send it to the clinical team.",
    });
  });

  it("lets the Children's Officer stand in for the principal in a child protection case", () => {
    expect(problems({ principalApproved: false })).toEqual({
      principalApproved: "Confirm the principal has approved, or will be told today.",
    });
    expect(
      problems({ principalApproved: false, abuseConcern: true, reportedToPrincipal: true }),
    ).toEqual({});
  });

  it("leaves no student to go on their own without parent consent", () => {
    expect(
      problems({
        parentConsent: "NOT_YET",
        studentAssent: false,
        selfNavigating: true,
        selfNavAgreed: true,
      }),
    ).toEqual({
      selfNavigating:
        "Record the parent's consent first. Without it, the referral waits as consent pending.",
    });
  });

  it("keeps no answer to a question that no longer applies", () => {
    const parsed = NewReferralSchema.parse({
      ...routine,
      reportedToPrincipal: true,
      consentWitness: "Deputy principal",
      selfNavReason: "Own doctor",
    });
    expect(parsed).toMatchObject({
      reportedToPrincipal: false,
      consentWitness: null,
      selfNavReason: null,
    });
    const phoned = NewReferralSchema.parse({
      ...routine,
      parentConsent: "PHONE_WITNESSED",
      consentWitness: "Deputy principal",
    });
    expect(phoned.consentWitness).toBe("Deputy principal");
  });

  it("needs the paper form's date, from the past year", () => {
    expect(problems({ enteredFromPaper: true })).toEqual({
      paperDate: "Add the date on the paper form.",
    });
    expect(problems({ enteredFromPaper: true, paperDate: "2026-03-05" })).toEqual({});
    expect(problems({ enteredFromPaper: true, paperDate: "2025-03-05" })).toEqual({});
    expect(problems({ enteredFromPaper: true, paperDate: "2026-03-06" })).toEqual({
      paperDate: "The date on the paper form is in the future.",
    });
    expect(problems({ enteredFromPaper: true, paperDate: "0226-03-02" })).toEqual({
      paperDate: "Check the date: a paper form over a year old cannot be entered.",
    });
  });

  it("takes only real calendar dates, and a follow-up from today on", () => {
    expect(problems({ followUpDate: "2026-02-30" })).toEqual({ followUpDate: "Choose a date." });
    expect(problems({ followUpDate: "20266-03-10" })).toEqual({ followUpDate: "Choose a date." });
    expect(problems({ enteredFromPaper: true, paperDate: "2026-13-01" })).toEqual({
      paperDate: "Choose a date.",
    });
    expect(problems({ followUpDate: "2026-03-05" })).toEqual({});
    expect(problems({ followUpDate: "2026-03-04" })).toEqual({
      followUpDate: "Choose a follow-up date from today on.",
    });
  });
});

describe("paperFormTime", () => {
  const morning = new Date("2026-12-16T07:15:00+03:00");

  it("takes a past paper form as 08:00 in Kenya on its date", () => {
    expect(paperFormTime("2026-12-15", morning).toISOString()).toBe("2026-12-15T05:00:00.000Z");
  });

  it("takes a form dated today as now until 08:00 has passed", () => {
    expect(paperFormTime("2026-12-16", morning).toISOString()).toBe("2026-12-16T04:15:00.000Z");
    const noon = new Date("2026-12-16T12:00:00+03:00");
    expect(paperFormTime("2026-12-16", noon).toISOString()).toBe("2026-12-16T05:00:00.000Z");
  });

  it("counts today in Kenya, not in UTC", () => {
    const lateUtc = new Date("2026-12-16T22:30:00Z");
    expect(paperFormTime("2026-12-17", lateUtc).toISOString()).toBe("2026-12-16T22:30:00.000Z");
  });
});
