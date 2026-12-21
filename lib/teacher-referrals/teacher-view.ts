import { addDays } from "date-fns";

import type {
  ReferralClosureOutcome,
  ReferralUrgency,
  TeacherReferralStatus as Status,
} from "#/db/enums";
import { kenyaDate } from "#/lib/teacher-referrals/form";
import { isOverdue, URGENCY_RANK } from "#/lib/teacher-referrals/queue";

// How a teacher sees their school's referrals. Every list is worked out from status and dates:
// there is no alerts table.

/** The status in the teacher's words: they hold some steps, the clinical team the others. */
export const TEACHER_STATUS_LABELS: Record<Status, string> = {
  BRIEF_SENT: "Brief to confirm",
  CONSENT_PENDING: "Consent pending",
  SELF_NAVIGATING: "Going on their own",
  SUBMITTED: "Sent",
  INFO_NEEDED: "Information needed",
  ACCEPTED: "Accepted",
  FACILITY_ASSIGNED: "Facility assigned",
  APPOINTMENT_SET: "Appointment set",
  DID_NOT_ATTEND: "Did not attend",
  SEEN: "Seen",
  IN_CARE: "In care",
  REFERRED_ONWARD: "Referred onward",
  CARE_COMPLETED: "Care completed",
  CLOSED: "Closed",
};

/** The statuses where the next step is the teacher's. */
const TEACHER_HOLDS: Status[] = [
  "BRIEF_SENT",
  "CONSENT_PENDING",
  "INFO_NEEDED",
  "DID_NOT_ATTEND",
  "CARE_COMPLETED",
];

/** What the teacher does next, for each status they hold. */
export const TEACHER_NEXT_STEP: Partial<Record<Status, string>> = {
  BRIEF_SENT: "Confirm the brief",
  CONSENT_PENDING: "Record the parent's consent",
  INFO_NEEDED: "Reply to the clinical team",
  DID_NOT_ATTEND: "Talk to the family, then ask for a rebooking",
  CARE_COMPLETED: "Follow up at school, then close",
};

// Once a visit is booked, or the student goes on their own, the teacher checks in on the
// follow-up date. Logging a follow-up moves the date on, or clears it.
export const FOLLOWING_UP: Status[] = [
  "APPOINTMENT_SET",
  "SEEN",
  "IN_CARE",
  "REFERRED_ONWARD",
  "CARE_COMPLETED",
  "SELF_NAVIGATING",
];

export type TeacherFacts = {
  status: Status;
  closureOutcome: ReferralClosureOutcome | null;
  urgency: ReferralUrgency;
  dueAt: Date | null;
  firstSeenAt: Date | null;
  followUpDate: Date | null;
  createdAt: Date;
};

const FOLLOW_UP_WINDOW_DAYS = 2;

/** The follow-up date is within two days, or past, while there is something to follow up. */
export function followUpDue(r: TeacherFacts, now: Date) {
  if (!r.followUpDate || !FOLLOWING_UP.includes(r.status)) return false;
  // A date column: midnight UTC on the date the teacher chose.
  return (
    r.followUpDate.toISOString().slice(0, 10) <= kenyaDate(addDays(now, FOLLOW_UP_WINDOW_DAYS))
  );
}

export const teacherHolds = (r: Pick<TeacherFacts, "status">) => TEACHER_HOLDS.includes(r.status);

// A referral past its deadline is the clinical team's to act on; the teacher sees it flagged instead.
export const needsAction = (r: TeacherFacts, now: Date) => teacherHolds(r) || followUpDue(r, now);

export const TEACHER_TABS = {
  action: { label: "Action needed" },
  progress: { label: "In progress" },
  closed: { label: "Closed" },
  all: { label: "All" },
} as const;

export type TeacherTab = keyof typeof TEACHER_TABS;

export function teacherTab(value?: string): TeacherTab {
  return value !== undefined && Object.hasOwn(TEACHER_TABS, value)
    ? (value as TeacherTab)
    : "action";
}

export function inTeacherTab(tab: TeacherTab, r: TeacherFacts, now: Date) {
  switch (tab) {
    case "action":
      return needsAction(r, now);
    case "progress":
      return r.status !== "CLOSED" && !teacherHolds(r);
    case "closed":
      return r.status === "CLOSED";
    case "all":
      return true;
  }
}

/** Most urgent first; within an urgency, the newest first. */
export function byUrgencyThenNewest(a: TeacherFacts, b: TeacherFacts) {
  return (
    URGENCY_RANK[a.urgency] - URGENCY_RANK[b.urgency] ||
    b.createdAt.getTime() - a.createdAt.getTime()
  );
}

/**
 * The school's counts leave out a clinical lead's brief until the teacher confirms it, and a brief
 * the lead withdrew.
 */
export const countsForSchool = (r: Pick<TeacherFacts, "status" | "closureOutcome">) =>
  r.status !== "BRIEF_SENT" && r.closureOutcome !== "BRIEF_WITHDRAWN";

export function teacherCounts(rows: TeacherFacts[], now: Date) {
  return {
    action: rows.filter((r) => needsAction(r, now)).length,
    open: rows.filter((r) => countsForSchool(r) && r.status !== "CLOSED").length,
    overdue: rows.filter((r) => isOverdue(r, now)).length,
    closed: rows.filter((r) => countsForSchool(r) && r.status === "CLOSED").length,
  };
}

export const PROGRESS_STEPS = [
  "Sent",
  "Accepted",
  "Facility assigned",
  "Appointment set",
  "Seen",
  "Closed",
] as const;

// How far along the steps a referral is: -1 before it is sent. Asking the school for information
// leaves it at Sent; a missed visit leaves it at Appointment set.
const STEP: Record<Status, number> = {
  BRIEF_SENT: -1,
  CONSENT_PENDING: -1,
  SELF_NAVIGATING: -1,
  SUBMITTED: 0,
  INFO_NEEDED: 0,
  ACCEPTED: 1,
  FACILITY_ASSIGNED: 2,
  APPOINTMENT_SET: 3,
  DID_NOT_ATTEND: 3,
  SEEN: 4,
  IN_CARE: 4,
  REFERRED_ONWARD: 4,
  CARE_COMPLETED: 4,
  CLOSED: 5,
};

export const progressStep = (status: Status) => STEP[status];
