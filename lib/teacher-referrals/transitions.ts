import { TeacherReferralStatus as Status } from "#/db/enums";
import { captureHandledError } from "#/lib/capture-error";
import { ActionError } from "#/lib/errors";

export type ReferralActor = "TEACHER" | "CLINICAL_LEAD" | "CLINICAL_TEAM";

// Every status change a referral can make, and who makes it. NEW is a referral being created
// (`from` is null).
// Changes that keep the status (a new facility while FACILITY_ASSIGNED, a note, a follow-up) are
// not transitions.
const TRANSITIONS: Record<Status | "NEW", Partial<Record<Status, ReferralActor>>> = {
  NEW: {
    BRIEF_SENT: "CLINICAL_LEAD",
    SUBMITTED: "TEACHER",
    CONSENT_PENDING: "TEACHER",
    SELF_NAVIGATING: "TEACHER",
  },
  BRIEF_SENT: { SUBMITTED: "TEACHER", CONSENT_PENDING: "TEACHER", SELF_NAVIGATING: "TEACHER" },
  CONSENT_PENDING: { SUBMITTED: "TEACHER" },
  SELF_NAVIGATING: { CLOSED: "TEACHER" },
  SUBMITTED: { ACCEPTED: "CLINICAL_TEAM", INFO_NEEDED: "CLINICAL_TEAM" },
  INFO_NEEDED: { SUBMITTED: "TEACHER" },
  ACCEPTED: { FACILITY_ASSIGNED: "CLINICAL_TEAM" },
  FACILITY_ASSIGNED: { APPOINTMENT_SET: "CLINICAL_TEAM" },
  APPOINTMENT_SET: {
    SEEN: "CLINICAL_TEAM",
    DID_NOT_ATTEND: "CLINICAL_TEAM",
    FACILITY_ASSIGNED: "CLINICAL_TEAM",
  },
  DID_NOT_ATTEND: {
    ACCEPTED: "TEACHER",
    APPOINTMENT_SET: "CLINICAL_TEAM",
    FACILITY_ASSIGNED: "CLINICAL_TEAM",
  },
  SEEN: {
    IN_CARE: "CLINICAL_TEAM",
    REFERRED_ONWARD: "CLINICAL_TEAM",
    CARE_COMPLETED: "CLINICAL_TEAM",
  },
  IN_CARE: { REFERRED_ONWARD: "CLINICAL_TEAM", CARE_COMPLETED: "CLINICAL_TEAM" },
  REFERRED_ONWARD: { CARE_COMPLETED: "CLINICAL_TEAM" },
  CARE_COMPLETED: { CLOSED: "TEACHER" },
  CLOSED: {},
};

export function canTransition(from: Status | null, to: Status, actor: ReferralActor) {
  return TRANSITIONS[from ?? "NEW"][to] === actor;
}

export function assertTransition(from: Status | null, to: Status, actor: ReferralActor) {
  if (canTransition(from, to, actor)) return;
  // Usually the page was stale: someone else moved the referral first. The move is reported so that
  // a caller asking for a move it should never make shows up too.
  const error = new ActionError("This referral has changed. Refresh the page and try again.");
  captureHandledError(error, "teacher-referrals", {
    tags: { from: from ?? "NEW", to, actor },
  });
  throw error;
}
