// @vitest-environment node
import { describe, expect, it } from "vitest";

import { type ConfirmBriefInput, ConfirmBriefSchema } from "#/lib/actions/teacher/referral-schemas";
import { briefBlocker, referralTag } from "#/lib/teacher-referrals/brief";
import { initialStatus, kenyaDate } from "#/lib/teacher-referrals/form";
import { describeEvent } from "#/lib/teacher-referrals/timeline";

const confirmed: ConfirmBriefInput = {
  urgency: "URGENT",
  principalApproved: true,
  studentAssent: true,
  parentConsent: "WRITTEN",
  consentWitness: null,
  reportedToPrincipal: false,
  shaStatus: "REGISTERED",
  followUpDate: kenyaDate(new Date()),
  escort: "Mother",
  selfNavigating: false,
  selfNavReason: null,
  selfNavAgreed: false,
};

function issues(values: Partial<ConfirmBriefInput>) {
  const result = ConfirmBriefSchema.safeParse({ ...confirmed, ...values });
  return result.success ? [] : result.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`);
}

/** The status the referral moves to, as the teacher's action works it out. */
function statusAfter(values: Partial<ConfirmBriefInput>) {
  const parsed = ConfirmBriefSchema.parse({ ...confirmed, ...values });
  return initialStatus({ ...parsed, abuseConcern: parsed.parentConsent === "PARENT_MAY_HARM" });
}

describe("confirming a clinical lead's brief", () => {
  it("sends a confirmed brief to the clinical team", () => {
    expect(statusAfter({})).toBe("SUBMITTED");
  });

  it("waits on consent when the parent has not consented", () => {
    expect(statusAfter({ parentConsent: "NOT_YET", studentAssent: false })).toBe("CONSENT_PENDING");
  });

  it("sends an emergency without consent, assent or the principal's approval", () => {
    expect(
      statusAfter({
        urgency: "EMERGENCY",
        parentConsent: "NOT_YET",
        studentAssent: false,
        principalApproved: false,
      }),
    ).toBe("SUBMITTED");
  });

  it("lets the student go on their own, keeping the reason", () => {
    const values = { selfNavigating: true, selfNavAgreed: true, selfNavReason: "Own doctor" };
    expect(statusAfter(values)).toBe("SELF_NAVIGATING");
    expect(ConfirmBriefSchema.parse({ ...confirmed, ...values }).selfNavReason).toBe("Own doctor");
  });

  it("asks for the principal's approval and the student's agreement", () => {
    expect(issues({ principalApproved: false, studentAssent: false })).toEqual([
      "principalApproved: Confirm the principal has approved, or will be told today.",
      "studentAssent: Explain the referral to the student and record their agreement.",
    ]);
  });

  it("asks for the witness to a phone consent", () => {
    expect(issues({ parentConsent: "PHONE_WITNESSED" })).toEqual([
      "consentWitness: Add the name of the witness to the phone consent.",
    ]);
  });

  it("asks that the principal is told when the parent may be the cause of harm", () => {
    expect(issues({ parentConsent: "PARENT_MAY_HARM" })).toEqual([
      "reportedToPrincipal: Tell the principal or the Children's Officer today, then tick this.",
    ]);
  });

  it("does not leave an emergency, a child protection case or missing consent to the student", () => {
    const alone = { selfNavigating: true, selfNavAgreed: true };
    expect(issues({ ...alone, urgency: "EMERGENCY" })).toEqual([
      "selfNavigating: An emergency cannot be left to the student. Send it to the clinical team.",
    ]);
    expect(
      issues({ ...alone, parentConsent: "PARENT_MAY_HARM", reportedToPrincipal: true }),
    ).toEqual([
      "selfNavigating: A child protection case cannot be left to the student. Send it to the clinical team.",
    ]);
    expect(issues({ ...alone, parentConsent: "NOT_YET" })).toEqual([
      "selfNavigating: Record the parent's consent first. Without it, the referral waits as consent pending.",
    ]);
    expect(issues({ selfNavigating: true })).toEqual([
      "selfNavAgreed: Agree it with the student first.",
    ]);
  });

  it("refuses a follow-up date in the past", () => {
    expect(issues({ followUpDate: "2020-01-01" })).toEqual([
      "followUpDate: Choose a follow-up date from today on.",
    ]);
  });
});

describe("a case's referral", () => {
  it("is tagged with its stage, or as closed", () => {
    expect(referralTag("BRIEF_SENT")).toBe("Referral: Brief sent");
    expect(referralTag("CONSENT_PENDING")).toBe("Referral: Consent pending");
    expect(referralTag("CLOSED")).toBe("Referral closed");
  });

  it("can be escalated only for a live case, a student on the register, no open referral and a teacher", () => {
    const ok = {
      caseTerminated: false,
      onRegister: true,
      schoolActive: true,
      openReferral: null,
      schoolHasTeacher: true,
    };
    expect(briefBlocker(ok)).toBeNull();
    expect(briefBlocker({ ...ok, caseTerminated: true })).toBe("This case is terminated.");
    expect(briefBlocker({ ...ok, schoolActive: false })).toBe(
      "This school is no longer on the programme.",
    );
    expect(briefBlocker({ ...ok, onRegister: false })).toBe(
      "This student is no longer on the school's register.",
    );
    expect(briefBlocker({ ...ok, openReferral: "SHR-00042" })).toBe(
      "This student already has an open referral, SHR-00042.",
    );
    expect(briefBlocker({ ...ok, schoolHasTeacher: false })).toBe(
      "The school has no teacher on the platform. Add one first.",
    );
  });
});

describe("a brief's timeline", () => {
  const line = (
    type: "CREATED" | "BRIEF_OPENED" | "CONFIRMED",
    toStatus: "BRIEF_SENT" | "SUBMITTED" | "CONSENT_PENDING" | null,
  ) => describeEvent({ type, toStatus, payload: null }, (iso) => iso);

  it("reads as the brief's steps", () => {
    expect(line("CREATED", "BRIEF_SENT")).toBe("Brief sent to the school");
    expect(line("BRIEF_OPENED", null)).toBe("The teacher opened the brief");
    expect(line("CONFIRMED", "SUBMITTED")).toBe("Brief confirmed and sent to the clinical team");
    expect(line("CONFIRMED", "CONSENT_PENDING")).toBe(
      "Brief confirmed, waiting for the parent's consent",
    );
  });
});
