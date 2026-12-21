import type {
  ReferralClosureOutcome,
  ReferralUrgency,
  TeacherReferralOrigin,
  TeacherReferralStatus as Status,
} from "#/db/enums";
import { URGENCY_RANK } from "#/lib/teacher-referrals/queue";
import { countsForSchool } from "#/lib/teacher-referrals/teacher-view";

// A school's referrals as counts, for the teacher to show the principal: no names, no clinical
// detail.

/** The stages a principal reads, in the teacher's words. Every status belongs to one. */
export const SUMMARY_STAGES = {
  WAITING_ON_SCHOOL: "Waiting on the school",
  GOING_ON_THEIR_OWN: "Going to a facility on their own",
  WITH_CLINICAL_TEAM: "With the clinical team",
  APPOINTMENT_SET: "Appointment set",
  MISSED_VISIT: "Missed a visit, to rebook",
  SEEN: "Seen, in care or referred onward",
  CARE_COMPLETED: "Care completed, to close",
  CLOSED: "Closed",
} as const;

export type SummaryStage = keyof typeof SUMMARY_STAGES;

const STAGE: Record<Status, SummaryStage> = {
  BRIEF_SENT: "WAITING_ON_SCHOOL",
  CONSENT_PENDING: "WAITING_ON_SCHOOL",
  INFO_NEEDED: "WAITING_ON_SCHOOL",
  SELF_NAVIGATING: "GOING_ON_THEIR_OWN",
  SUBMITTED: "WITH_CLINICAL_TEAM",
  ACCEPTED: "WITH_CLINICAL_TEAM",
  FACILITY_ASSIGNED: "WITH_CLINICAL_TEAM",
  APPOINTMENT_SET: "APPOINTMENT_SET",
  DID_NOT_ATTEND: "MISSED_VISIT",
  SEEN: "SEEN",
  IN_CARE: "SEEN",
  REFERRED_ONWARD: "SEEN",
  CARE_COMPLETED: "CARE_COMPLETED",
  CLOSED: "CLOSED",
};

export type SummaryFacts = {
  origin: TeacherReferralOrigin;
  status: Status;
  closureOutcome: ReferralClosureOutcome | null;
  urgency: ReferralUrgency;
  submittedAt: Date | null;
  dueAt: Date | null;
  firstSeenAt: Date | null;
  infoRequestedAt: Date | null;
  closedAt: Date | null;
};

/**
 * Whether a referral met its deadline for the first visit, judged when its clock stopped, or null
 * while it still can. Only referrals sent to the clinical team have a deadline. The clock stops at
 * the first visit, at closing, or while the school is asked for information.
 */
export function deadlineMet(r: SummaryFacts, now: Date): boolean | null {
  if (!r.submittedAt || !r.dueAt) return null;
  if (r.firstSeenAt) return r.firstSeenAt <= r.dueAt;
  const stoppedAt =
    r.status === "CLOSED" ? r.closedAt : r.status === "INFO_NEEDED" ? r.infoRequestedAt : now;
  return stoppedAt && r.dueAt < stoppedAt ? false : null;
}

const DAY_MS = 24 * 60 * 60 * 1000;

export function schoolSummary(all: SummaryFacts[], now: Date) {
  const rows = all.filter(countsForSchool);
  const count = <K extends string>(keys: readonly K[], keyOf: (r: SummaryFacts) => K) =>
    keys.map((key) => ({ key, count: rows.filter((r) => keyOf(r) === key).length }));

  const met = rows.map((r) => deadlineMet(r, now)).filter((m) => m !== null);
  const onTime = met.filter(Boolean).length;
  const decided = met.length;
  const seen = rows.flatMap(({ submittedAt, firstSeenAt }) =>
    submittedAt && firstSeenAt ? [{ submittedAt, firstSeenAt }] : [],
  );
  const days = seen.map((r) => (r.firstSeenAt.getTime() - r.submittedAt.getTime()) / DAY_MS);

  return {
    total: rows.length,
    startedBySchool: rows.filter((r) => r.origin === "TEACHER").length,
    byStage: count(Object.keys(SUMMARY_STAGES) as SummaryStage[], (r) => STAGE[r.status]),
    byUrgency: count(
      (Object.keys(URGENCY_RANK) as ReferralUrgency[]).toSorted(
        (a, b) => URGENCY_RANK[a] - URGENCY_RANK[b],
      ),
      (r) => r.urgency,
    ),
    /** A whole percentage, or null before any referral was due. */
    seenOnTimePercent: decided > 0 ? Math.round((100 * onTime) / decided) : null,
    /** Days from sending to the first visit, to one decimal, or null before anyone was seen. */
    averageDaysToFirstVisit:
      days.length > 0
        ? Math.round((10 * days.reduce((a, b) => a + b, 0)) / days.length) / 10
        : null,
  };
}
