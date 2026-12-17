import { addDays, addHours, format, isAfter, setHours, startOfDay, startOfHour } from "date-fns";

import type { ReferralUrgency, TeacherReferralStatus as Status } from "#/db/enums";

// The clinical team's queue, by where each referral is in its journey. A referral appears once it
// has been sent to the team (submitted_at is set), so consent pending and self-navigating ones
// never do.
export const QUEUE_TABS = {
  new: { label: "New", statuses: ["SUBMITTED"] },
  coordinating: {
    label: "Coordinating",
    statuses: ["ACCEPTED", "INFO_NEEDED", "FACILITY_ASSIGNED"],
  },
  care: {
    label: "Appointment and care",
    statuses: ["APPOINTMENT_SET", "DID_NOT_ATTEND", "SEEN", "IN_CARE", "REFERRED_ONWARD"],
  },
  completed: { label: "Completed", statuses: ["CARE_COMPLETED", "CLOSED"] },
  all: { label: "All", statuses: null },
} satisfies Record<string, { label: string; statuses: Status[] | null }>;

export type QueueTab = keyof typeof QUEUE_TABS;

export function queueTab(value: string | undefined): QueueTab {
  return value !== undefined && Object.hasOwn(QUEUE_TABS, value) ? (value as QueueTab) : "new";
}

export function inTab(tab: QueueTab, status: Status) {
  const { statuses } = QUEUE_TABS[tab];
  return statuses === null || (statuses as Status[]).includes(status);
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
};

/** Most urgent first; within an urgency, the nearest deadline first. */
export function byUrgencyThenDeadline(a: QueueFacts, b: QueueFacts) {
  return (
    URGENCY_RANK[a.urgency] - URGENCY_RANK[b.urgency] ||
    (a.dueAt?.getTime() ?? Infinity) - (b.dueAt?.getTime() ?? Infinity)
  );
}

type DeadlineFacts = Pick<QueueFacts, "status" | "firstSeenAt" | "dueAt">;

export const notYetSeen = (r: Pick<QueueFacts, "status" | "firstSeenAt">) =>
  r.firstSeenAt === null && r.status !== "CLOSED";

// The deadline is for the first visit, and its clock stops while the school is asked for
// information.
export const isOverdue = (r: DeadlineFacts, now: Date) =>
  notYetSeen(r) && r.status !== "INFO_NEEDED" && r.dueAt !== null && r.dueAt < now;

export const isOpenEmergency = (r: QueueFacts) => r.urgency === "EMERGENCY" && notYetSeen(r);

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
    emergencyOrUrgent: rows.filter(
      (r) => (r.urgency === "EMERGENCY" || r.urgency === "URGENT") && notYetSeen(r),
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
