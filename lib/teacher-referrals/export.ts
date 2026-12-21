import { formatInTimeZone } from "date-fns-tz";

import {
  PARENT_CONSENT_LABELS,
  REFERRAL_CLOSURE_OUTCOME_LABELS,
  REFERRAL_SERVICE_LABELS,
  REFERRAL_URGENCY_LABELS,
  SCHOOL_ATTENDANCE_LABELS,
  SHA_STATUS_LABELS,
  TEACHER_REFERRAL_STATUS_LABELS,
} from "#/db/enums";
import { csvOf } from "#/lib/csv";
import { SCHOOL_TIME_ZONE } from "#/lib/schedule-view";
import type { ExportReferral } from "#/lib/teacher-referrals/clinical-queries";
import { deadlineMet } from "#/lib/teacher-referrals/school-summary";

const DAY_MS = 24 * 60 * 60 * 1000;

const time = (date: Date | null) =>
  date ? formatInTimeZone(date, SCHOOL_TIME_ZONE, "yyyy-MM-dd HH:mm") : "";
// A date column: midnight UTC on the date chosen.
const day = (date: Date | null) => (date ? date.toISOString().slice(0, 10) : "");
const label = <K extends string>(labels: Record<K, string>, key: K | null) =>
  key ? labels[key] : "";
const yesNo = (value: boolean | null) => (value === null ? "" : value ? "Yes" : "No");

// Each column's header and its value. Times are in Kenya time.
const COLUMNS: [string, (r: ExportReferral, now: Date) => string][] = [
  ["Reference", (r) => r.reference],
  ["Referral ID", (r) => r.id],
  ["Student ID", (r) => r.studentId],
  ["School", (r) => r.schoolName],
  ["Hub", (r) => r.hubName],
  ["Started by", (r) => (r.origin === "TEACHER" ? "Teacher" : "Clinical lead")],
  ["Urgency", (r) => REFERRAL_URGENCY_LABELS[r.urgency]],
  ["Service", (r) => REFERRAL_SERVICE_LABELS[r.service]],
  ["Consent", (r) => label(PARENT_CONSENT_LABELS, r.parentConsent)],
  ["SHA", (r) => label(SHA_STATUS_LABELS, r.shaStatus)],
  ["Facility", (r) => r.facilityName ?? ""],
  ["Status", (r) => TEACHER_REFERRAL_STATUS_LABELS[r.status]],
  ["Closure outcome", (r) => label(REFERRAL_CLOSURE_OUTCOME_LABELS, r.closureOutcome)],
  ["Created", (r) => time(r.createdAt)],
  ["Entered from paper", (r) => yesNo(r.enteredFromPaper)],
  ["Reopened after care", (r) => yesNo(r.reopenedAfterCare)],
  ["Sent to the clinical team", (r) => time(r.submittedAt)],
  ["Accepted", (r) => time(r.acceptedAt)],
  ["Facility assigned", (r) => time(r.facilityAssignedAt)],
  ["Appointment set", (r) => time(r.appointmentSetAt)],
  ["First seen", (r) => time(r.firstSeenAt)],
  ["Care completed", (r) => time(r.careCompletedAt)],
  ["Closed", (r) => time(r.closedAt)],
  ["Deadline met", (r, now) => yesNo(deadlineMet(r, now))],
  [
    "Days to first visit",
    (r) =>
      r.submittedAt && r.firstSeenAt
        ? ((r.firstSeenAt.getTime() - r.submittedAt.getTime()) / DAY_MS).toFixed(1)
        : "",
  ],
  ["Missed visits", (r) => String(r.missedVisits)],
  ["Rebooks", (r) => String(r.rebooks)],
  ["Facility changes", (r) => String(r.facilityChanges)],
  ["Went on their own", (r) => yesNo(r.selfNavigation > 0)],
  ["Support requests", (r) => String(r.supportRequests)],
  ["Latest follow-up", (r) => day(r.followUpDate)],
  [
    "Latest follow-up: school attendance",
    (r) => label(SCHOOL_ATTENDANCE_LABELS, r.followUpAttendance),
  ],
  [
    "Latest follow-up: student's rating",
    (r) => (r.followUpRating === null ? "" : String(r.followUpRating)),
  ],
];

/** The referrals as CSV, one row each. */
export function referralCsv(rows: ExportReferral[], now: Date) {
  return csvOf([
    COLUMNS.map(([header]) => header),
    ...rows.map((r) => COLUMNS.map(([, cell]) => cell(r, now))),
  ]);
}
