import type { ReferralClosureOutcome, TeacherReferralStatus as Status } from "#/db/enums";
import { NOT_SENT } from "./queue";
import { FOLLOWING_UP } from "./teacher-view";
import { canTransition } from "./transitions";

// What a teacher does to see a referral through, after sending it.
export type TeacherAction =
  | "confirmBrief"
  | "consent"
  | "reply"
  | "rebook"
  | "followUp"
  | "close"
  | "support";

// The outcomes that fit each status a teacher may close from. A referral that stalled before a
// visit (no consent, no reply, a missed visit) can only end with the family declining or the
// student leaving; one that reached care, or went on its own, can end in care.
const STALLED: ReferralClosureOutcome[] = ["FAMILY_DECLINED", "STUDENT_LEFT_SCHOOL"];
const CLOSING_OUTCOMES: Partial<Record<Status, ReferralClosureOutcome[]>> = {
  CARE_COMPLETED: [
    "CARE_COMPLETED",
    "CONTINUING_CARE_PRIVATELY",
    "REFERRED_ONWARD_ATTENDING",
    "STUDENT_LEFT_SCHOOL",
  ],
  SELF_NAVIGATING: [
    "SEEN_SELF_NAVIGATING",
    "CONTINUING_CARE_PRIVATELY",
    "FAMILY_DECLINED",
    "STUDENT_LEFT_SCHOOL",
  ],
  // The teacher closes a brief the family declined; the lead withdraws one that is no longer needed.
  BRIEF_SENT: STALLED,
  CONSENT_PENDING: STALLED,
  INFO_NEEDED: STALLED,
  DID_NOT_ATTEND: STALLED,
};

type VisitFacts = { firstSeenAt: Date | null; reopenedAfterCare: boolean };

/**
 * The student has been seen at a facility: in this episode, or before an emergency reopened the
 * referral after care. Reopening clears the first-seen time, so the new emergency counts as unseen.
 */
export const everSeen = (r: VisitFacts) => r.firstSeenAt !== null || r.reopenedAfterCare;

/** Reopened by an emergency after care, with no visit since. */
export const waitingAfterReopen = (r: VisitFacts) => r.reopenedAfterCare && r.firstSeenAt === null;

/**
 * The outcomes the teacher or the clinical team can close this referral with; none if they cannot
 * close it. The clinical team closes only referrals it was never sent: one it works ends through
 * its stages and the school's follow-up. The exception is a referral reopened by an emergency after
 * care, with no visit since: the earlier care is real, so the team can close it with how that care
 * ended. Once the new episode has a visit, it ends through its stages again.
 */
export function closingOutcomes(
  status: Status,
  actor: "TEACHER" | "CLINICAL_TEAM" = "TEACHER",
  afterReopen = false,
): ReferralClosureOutcome[] {
  if (actor === "CLINICAL_TEAM" && afterReopen) {
    return canTransition(status, "CLOSED", actor) ? (CLOSING_OUTCOMES.CARE_COMPLETED ?? []) : [];
  }
  if (actor === "CLINICAL_TEAM" && !NOT_SENT.includes(status)) return [];
  return canTransition(status, "CLOSED", actor) ? (CLOSING_OUTCOMES[status] ?? []) : [];
}

/** The teacher's actions on a referral, the one to do next first. */
export function teacherActions(status: Status): TeacherAction[] {
  if (status === "CLOSED") return [];
  const actions: TeacherAction[] = [];
  if (status === "BRIEF_SENT") actions.push("confirmBrief");
  if (status === "CONSENT_PENDING") actions.push("consent");
  if (status === "INFO_NEEDED") actions.push("reply");
  if (status === "DID_NOT_ATTEND") actions.push("rebook");
  // Care is complete: closing is what is left. Otherwise checking in comes first.
  if (status === "CARE_COMPLETED") actions.push("close");
  if (FOLLOWING_UP.includes(status)) actions.push("followUp");
  if (status !== "CARE_COMPLETED" && closingOutcomes(status).length > 0) actions.push("close");
  // A support request reaches the clinical team on the referral, so only once it has been sent.
  if (!NOT_SENT.includes(status)) actions.push("support");
  return actions;
}

/**
 * How a teacher reports an emergency for a student whose referral is open, keeping the one
 * referral. One waiting on the teacher is sent to the clinical team as an emergency, with its
 * answers updated. One the clinical team holds becomes an emergency with a note, and keeps its
 * stage. One whose care is completed reopens with a note: it goes back to the clinical team as a
 * new emergency, as any other emergency does. A closed referral has none: the teacher starts a new
 * one.
 */
export type Escalation = "SEND" | "FLAG" | "REOPEN";

const WAITING_ON_TEACHER: Status[] = [
  "BRIEF_SENT",
  "CONSENT_PENDING",
  "INFO_NEEDED",
  "SELF_NAVIGATING",
];

export function escalation(status: Status): Escalation | null {
  if (status === "CLOSED") return null;
  if (status === "CARE_COMPLETED") return "REOPEN";
  return WAITING_ON_TEACHER.includes(status) ? "SEND" : "FLAG";
}

/** Why a teacher asks Shamiri for help: only for cases the pathway cannot handle. */
export const SUPPORT_REASONS = {
  EMERGENCY: "An emergency the school cannot manage",
  STUCK: "The referral is stuck after two attempts with the clinical team",
  OTHER: "Another extreme case",
} as const;
export type SupportReason = keyof typeof SUPPORT_REASONS;
