import { addDays, addHours, format, isAfter, setHours, startOfDay, startOfHour } from "date-fns";

import type { ReferralUrgency, TeacherReferralStatus as Status } from "#/db/enums";

/**
 * Where a referral sits for the clinical team. SENT referrals are the team's to work. CONSENT ones
 * wait on the parent before the teacher sends them, and SELF ones go to a facility without the team.
 * Neither has a deadline, and neither asks the team to act.
 */
export type QueueTrack = "SENT" | "CONSENT" | "SELF";

type Tab = { label: string; statuses: Status[] | null; tracks: QueueTrack[]; counted: boolean };

// The clinical team's queue, by where each referral is in its journey. All holds every tab before
// it; referrals going on their own sit apart after it, so they never call for the team's attention.
export const QUEUE_TABS = {
  new: { label: "New", statuses: ["SUBMITTED"], tracks: ["SENT"], counted: true },
  coordinating: {
    label: "Coordinating",
    statuses: ["ACCEPTED", "INFO_NEEDED", "FACILITY_ASSIGNED"],
    tracks: ["SENT"],
    counted: true,
  },
  care: {
    label: "Appointment and care",
    statuses: ["APPOINTMENT_SET", "DID_NOT_ATTEND", "SEEN", "IN_CARE", "REFERRED_ONWARD"],
    tracks: ["SENT"],
    counted: true,
  },
  completed: {
    label: "Completed",
    statuses: ["CARE_COMPLETED", "CLOSED"],
    tracks: ["SENT", "CONSENT"],
    counted: true,
  },
  consent: {
    label: "Waiting for consent",
    statuses: ["CONSENT_PENDING"],
    tracks: ["CONSENT"],
    counted: true,
  },
  all: { label: "All", statuses: null, tracks: ["SENT", "CONSENT"], counted: false },
  selfNavigating: {
    label: "Going on their own",
    statuses: null,
    tracks: ["SELF"],
    counted: false,
  },
} satisfies Record<string, Tab>;

export type QueueTab = keyof typeof QUEUE_TABS;

export function queueTab(value: string | undefined): QueueTab {
  return value !== undefined && Object.hasOwn(QUEUE_TABS, value) ? (value as QueueTab) : "new";
}

export function inTab(tab: QueueTab, r: { status: Status; track: QueueTrack }) {
  const { statuses, tracks }: Tab = QUEUE_TABS[tab];
  return tracks.includes(r.track) && (statuses === null || statuses.includes(r.status));
}

export const URGENCY_RANK: Record<ReferralUrgency, number> = {
  EMERGENCY: 0,
  URGENT: 1,
  PRIORITY: 2,
  ROUTINE: 3,
};

export type QueueFacts = {
  status: Status;
  urgency: ReferralUrgency;
  dueAt: Date | null;
  firstSeenAt: Date | null;
  appointmentAt: Date | null;
  lastTeacherUpdateAt: Date | null;
  lastClinicalTeamAt: Date | null;
  lastClinicalTeamStepAt: Date | null;
  lastEmergencyReportAt: Date | null;
};

/** Most urgent first; within an urgency, the nearest deadline first. */
export function byUrgencyThenDeadline(a: QueueFacts, b: QueueFacts) {
  return (
    URGENCY_RANK[a.urgency] - URGENCY_RANK[b.urgency] ||
    (a.dueAt?.getTime() ?? Infinity) - (b.dueAt?.getTime() ?? Infinity)
  );
}

type DeadlineFacts = Pick<QueueFacts, "status" | "firstSeenAt" | "dueAt">;

// Statuses a referral holds before, or instead of, going to the clinical team.
export const NOT_SENT: Status[] = ["BRIEF_SENT", "CONSENT_PENDING", "SELF_NAVIGATING"];

/** Sent to the clinical team, still open, and the student not yet seen. */
export const notYetSeen = (r: Pick<QueueFacts, "status" | "firstSeenAt">) =>
  r.firstSeenAt === null && r.status !== "CLOSED" && !NOT_SENT.includes(r.status);

// The deadline is for the first visit, and its clock stops while the school is asked for
// information.
export const isOverdue = (r: DeadlineFacts, now: Date) =>
  notYetSeen(r) && r.status !== "INFO_NEEDED" && r.dueAt !== null && r.dueAt < now;

/**
 * The teacher reported an emergency on the referral, and the clinical team has taken no step the
 * school can see since.
 */
export const emergencyUnanswered = (
  r: Pick<QueueFacts, "lastEmergencyReportAt" | "lastClinicalTeamStepAt">,
) =>
  r.lastEmergencyReportAt !== null &&
  (r.lastClinicalTeamStepAt === null || r.lastEmergencyReportAt > r.lastClinicalTeamStepAt);

// A student already seen can have a new emergency: it stays open until the team acts on it.
export const isOpenEmergency = (r: QueueFacts) =>
  r.urgency === "EMERGENCY" && (notYetSeen(r) || (r.status !== "CLOSED" && emergencyUnanswered(r)));

/**
 * The teacher replied, asked for a rebooking, raised a concern or asked Shamiri for support since
 * the team last acted.
 */
export const updatedByTeacher = (r: QueueFacts) =>
  r.lastTeacherUpdateAt !== null &&
  (r.lastClinicalTeamAt === null || r.lastTeacherUpdateAt > r.lastClinicalTeamAt);

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export function queueCounts(rows: QueueFacts[], now: Date) {
  return {
    new: rows.filter((r) => r.status === "SUBMITTED").length,
    // The same emergencies as the banner, seen students with a new emergency included.
    emergencyOrUrgent: rows.filter(
      (r) => isOpenEmergency(r) || (r.urgency === "URGENT" && notYetSeen(r)),
    ).length,
    overdue: rows.filter((r) => isOverdue(r, now)).length,
    // Across every tab: a concern on a completed referral must not wait unseen in its tab.
    teacherUpdates: rows.filter((r) => r.status !== "CLOSED" && updatedByTeacher(r)).length,
    appointmentsThisWeek: rows.filter(
      (r) =>
        r.status === "APPOINTMENT_SET" &&
        r.appointmentAt !== null &&
        r.appointmentAt >= now &&
        r.appointmentAt.getTime() < now.getTime() + WEEK_MS,
    ).length,
  };
}

const LEAD_DAYS: Record<ReferralUrgency, number> = {
  EMERGENCY: 0,
  URGENT: 1,
  PRIORITY: 3,
  ROUTINE: 7,
};

/**
 * The appointment the dialog suggests, as a datetime-local value in the browser's time zone: 10:00
 * on the day the urgency allows, or the next whole hour when that is already past.
 */
export function suggestedAppointment(urgency: ReferralUrgency, now: Date) {
  const tenAm = setHours(startOfDay(addDays(now, LEAD_DAYS[urgency])), 10);
  const at = isAfter(tenAm, now) ? tenAm : startOfHour(addHours(now, 1));
  return format(at, "yyyy-MM-dd'T'HH:mm");
}
