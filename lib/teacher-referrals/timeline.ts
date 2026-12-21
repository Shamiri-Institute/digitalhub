import { and, desc, eq, sql } from "drizzle-orm";

import { db } from "#/db/client";
import {
  REFERRAL_CLOSURE_OUTCOME_LABELS,
  type ReferralClosureOutcome,
  TEACHER_REFERRAL_STATUS_LABELS,
  type TeacherReferralEventType,
  type TeacherReferralStatus,
} from "#/db/enums";
import { clinicalLead, clinicalTeam, teacher, teacherReferralEvent } from "#/db/schema";
import { SUPPORT_REASONS } from "./follow-through";

// A teacher never sees the clinical team's coordination notes or any other CLINICAL event.
export type ReferralViewer = "TEACHER" | "CLINICAL";

/** A referral's events, newest first, with the name of whoever made each one. */
export function referralTimeline(referralId: string, viewer: ReferralViewer) {
  const event = teacherReferralEvent;
  return db
    .select({
      id: event.id,
      occurredAt: event.occurredAt,
      actorRole: event.actorRole,
      type: event.type,
      audience: event.audience,
      toStatus: event.toStatus,
      payload: event.payload,
      actorName: sql<
        string | null
      >`coalesce(${teacher.teacherName}, ${clinicalTeam.name}, ${clinicalLead.clinicalLeadName})`,
    })
    .from(event)
    .leftJoin(teacher, and(eq(event.actorRole, "TEACHER"), eq(teacher.id, event.actorId)))
    .leftJoin(
      clinicalTeam,
      and(eq(event.actorRole, "CLINICAL_TEAM"), eq(clinicalTeam.id, event.actorId)),
    )
    .leftJoin(
      clinicalLead,
      and(eq(event.actorRole, "CLINICAL_LEAD"), eq(clinicalLead.id, event.actorId)),
    )
    .where(
      and(
        eq(event.referralId, referralId),
        viewer === "TEACHER" ? eq(event.audience, "ALL") : undefined,
      ),
    )
    .orderBy(desc(event.occurredAt), desc(event.createdAt));
}

export type TimelineEvent = Awaited<ReturnType<typeof referralTimeline>>[number];

/** A text field of an event's payload, or null when it is missing or empty. */
export function payloadText(payload: unknown, key: string) {
  if (typeof payload !== "object" || payload === null || !(key in payload)) return null;
  const value = (payload as Record<string, unknown>)[key];
  return typeof value === "string" && value !== "" ? value : null;
}

/** Why the teacher asked Shamiri for support, as the teacher chose it. */
export function supportReason(payload: unknown) {
  const reason = payloadText(payload, "reason");
  return reason && Object.hasOwn(SUPPORT_REASONS, reason)
    ? SUPPORT_REASONS[reason as keyof typeof SUPPORT_REASONS]
    : null;
}

const withDetail = (text: string, detail: string | null) => (detail ? `${text}: ${detail}` : text);

/** Details in reading order, each labelled, skipping the empty ones. */
const details = (...parts: (string | null)[]) =>
  parts
    .filter((part): part is string => Boolean(part))
    .map((part) => part.replace(/\.+$/, ""))
    .join(". ") || null;
const labelled = (label: string, value: string | null) => value && `${label}: ${value}`;

/** One line for the timeline. Dates in the payload are formatted by `formatDate`. */
export function describeEvent(
  e: Pick<TimelineEvent, "type" | "toStatus" | "payload">,
  formatDate: (iso: string) => string,
): string {
  const p = e.payload;
  // The facility and how it was arranged: the record of an episode, kept once a referral reopens.
  const facility = details(
    payloadText(p, "facilityName"),
    labelled("How", payloadText(p, "how")),
    labelled("Contact", payloadText(p, "contactPerson")),
  );
  const at = payloadText(p, "at");
  // An emergency reported on an open referral records the urgency it had before.
  const escalated = payloadText(p, "escalatedFrom") !== null;
  const describe: Partial<Record<TeacherReferralEventType, () => string>> = {
    CREATED: () =>
      e.toStatus === "SUBMITTED"
        ? "Sent to the clinical team"
        : e.toStatus === "BRIEF_SENT"
          ? "Brief sent to the school"
          : "Referral recorded",
    BRIEF_OPENED: () => "The teacher opened the brief",
    CONFIRMED: () =>
      e.toStatus === "SUBMITTED"
        ? "Brief confirmed and sent to the clinical team"
        : "Brief confirmed, waiting for the parent's consent",
    SUBMITTED: () =>
      escalated ? "Emergency reported and sent to the clinical team" : "Sent to the clinical team",
    CONSENT_RECORDED: () => "Consent recorded and sent to the clinical team",
    SELF_NAVIGATION: () => "The student is going to a facility on their own",
    ACCEPTED: () => "Accepted by the clinical team",
    INFO_REQUESTED: () => withDetail("Asked the school", payloadText(p, "request")),
    TEACHER_REPLIED: () => withDetail("The school replied", payloadText(p, "reply")),
    FACILITY_ASSIGNED: () => withDetail("Facility assigned", facility),
    FACILITY_CHANGED: () =>
      withDetail("Facility changed", details(facility, labelled("Why", payloadText(p, "reason")))),
    APPOINTMENT_SET: () =>
      withDetail(
        payloadText(p, "kind") === "REBOOKED"
          ? "Rebooked"
          : payloadText(p, "kind") === "CHANGED"
            ? "Appointment changed"
            : "Appointment set",
        details(
          at && formatDate(at),
          labelled("With", payloadText(p, "with")),
          labelled("Bring", payloadText(p, "bring")),
        ),
      ),
    REBOOK_REQUESTED: () =>
      withDetail("The school asked for a rebooking", payloadText(p, "reason")),
    CONCERN_RAISED: () =>
      withDetail(
        !escalated
          ? "The school raised a concern"
          : e.toStatus === "SUBMITTED"
            ? "The school reported an emergency and the referral went back to the clinical team"
            : "The school reported an emergency",
        payloadText(p, "concern"),
      ),
    STAGE_UPDATED: () =>
      withDetail(
        e.toStatus ? TEACHER_REFERRAL_STATUS_LABELS[e.toStatus] : "Stage updated",
        details(
          payloadText(p, "referredOnwardTo"),
          labelled("Next step", payloadText(p, "nextStep")),
          labelled("School support", payloadText(p, "schoolSupport")),
        ),
      ),
    NOTE_ADDED: () => payloadText(p, "text") ?? "Note added",
    SUPPORT_REQUESTED: () => {
      const detail = [supportReason(p), payloadText(p, "note")].filter(Boolean).join(". ");
      return withDetail("Asked Shamiri for support", detail || null);
    },
    CLOSED: () => {
      const outcome = payloadText(p, "outcome") as ReferralClosureOutcome | null;
      return withDetail("Closed", outcome && REFERRAL_CLOSURE_OUTCOME_LABELS[outcome]);
    },
  };
  return (
    describe[e.type]?.() ??
    (e.toStatus
      ? TEACHER_REFERRAL_STATUS_LABELS[e.toStatus as TeacherReferralStatus]
      : e.type.toLowerCase())
  );
}
