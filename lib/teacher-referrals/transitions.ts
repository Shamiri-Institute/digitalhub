import { TeacherReferralStatus as Status } from "#/db/enums";
import { captureHandledError } from "#/lib/capture-error";
import { ActionError } from "#/lib/errors";

export type ReferralActor = "TEACHER" | "CLINICAL_LEAD" | "CLINICAL_TEAM";

// Every status change a referral can make, and who may make it. NEW is a referral being created
// (`from` is null).
// Changes that keep the status (a new facility while FACILITY_ASSIGNED, a note, a follow-up) are
// not transitions.
// A referral that stalls is closed with an outcome such as FAMILY_DECLINED: by the teacher from the
// stages waiting on them, by the clinical team from any open status. The clinical lead who holds the
// case can withdraw its brief until the teacher confirms it: a brief the teacher cannot or will not act
// on would otherwise stay open, and block the student, for good.
// A student going on their own whose concern becomes an emergency is sent to the clinical team.
// So is one whose care is completed: the referral reopens as a new emergency.
// From an appointment on, the clinical team moves between the care stages, rebooks and changes the
// facility freely (spec section 4.3).
const T: ReferralActor[] = ["TEACHER"];
const LEAD: ReferralActor[] = ["CLINICAL_LEAD"];
const TEAM: ReferralActor[] = ["CLINICAL_TEAM"];
const BOTH: ReferralActor[] = ["TEACHER", "CLINICAL_TEAM"];

const TRANSITIONS: Record<Status | "NEW", Partial<Record<Status, ReferralActor[]>>> = {
  NEW: { BRIEF_SENT: LEAD, SUBMITTED: T, CONSENT_PENDING: T, SELF_NAVIGATING: T },
  BRIEF_SENT: {
    SUBMITTED: T,
    CONSENT_PENDING: T,
    SELF_NAVIGATING: T,
    CLOSED: ["TEACHER", "CLINICAL_LEAD", "CLINICAL_TEAM"],
  },
  CONSENT_PENDING: { SUBMITTED: T, CLOSED: BOTH },
  SELF_NAVIGATING: { SUBMITTED: T, CLOSED: BOTH },
  SUBMITTED: { ACCEPTED: TEAM, INFO_NEEDED: TEAM, CLOSED: TEAM },
  INFO_NEEDED: { SUBMITTED: T, CLOSED: BOTH },
  ACCEPTED: { FACILITY_ASSIGNED: TEAM, CLOSED: TEAM },
  FACILITY_ASSIGNED: { APPOINTMENT_SET: TEAM, CLOSED: TEAM },
  APPOINTMENT_SET: {
    SEEN: TEAM,
    DID_NOT_ATTEND: TEAM,
    IN_CARE: TEAM,
    REFERRED_ONWARD: TEAM,
    CARE_COMPLETED: TEAM,
    FACILITY_ASSIGNED: TEAM,
    CLOSED: TEAM,
  },
  DID_NOT_ATTEND: {
    ACCEPTED: T,
    SEEN: TEAM,
    IN_CARE: TEAM,
    REFERRED_ONWARD: TEAM,
    CARE_COMPLETED: TEAM,
    APPOINTMENT_SET: TEAM,
    FACILITY_ASSIGNED: TEAM,
    CLOSED: BOTH,
  },
  SEEN: {
    DID_NOT_ATTEND: TEAM,
    IN_CARE: TEAM,
    REFERRED_ONWARD: TEAM,
    CARE_COMPLETED: TEAM,
    APPOINTMENT_SET: TEAM,
    FACILITY_ASSIGNED: TEAM,
    CLOSED: TEAM,
  },
  IN_CARE: {
    SEEN: TEAM,
    DID_NOT_ATTEND: TEAM,
    REFERRED_ONWARD: TEAM,
    CARE_COMPLETED: TEAM,
    APPOINTMENT_SET: TEAM,
    FACILITY_ASSIGNED: TEAM,
    CLOSED: TEAM,
  },
  REFERRED_ONWARD: {
    SEEN: TEAM,
    DID_NOT_ATTEND: TEAM,
    IN_CARE: TEAM,
    CARE_COMPLETED: TEAM,
    APPOINTMENT_SET: TEAM,
    FACILITY_ASSIGNED: TEAM,
    CLOSED: TEAM,
  },
  CARE_COMPLETED: { SUBMITTED: T, CLOSED: BOTH },
  CLOSED: {},
};

export function canTransition(from: Status | null, to: Status, actor: ReferralActor) {
  return TRANSITIONS[from ?? "NEW"][to]?.includes(actor) ?? false;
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
