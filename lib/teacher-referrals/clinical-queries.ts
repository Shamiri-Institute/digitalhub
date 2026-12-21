import "server-only";

import { and, asc, desc, eq, isNull, ne, type SQL, sql } from "drizzle-orm";
import { notFound } from "next/navigation";

import { currentClinicalLead, currentClinicalTeam } from "#/app/auth";
import { db } from "#/db/client";
import {
  hub,
  referralFacility,
  school,
  student,
  teacher,
  teacherReferral,
  teacherReferralBrief,
  teacherReferralClinicalNote,
  teacherReferralEvent,
  teacherReferralFollowUp,
} from "#/db/schema";
import { getActiveProjectId } from "#/lib/active-project-id";
import { queueTrack, seenByClinicalTeam } from "#/lib/teacher-referrals/clinical-team-view";
import { referralFollowUps } from "#/lib/teacher-referrals/follow-ups";
import { payloadText, referralTimeline, supportReason } from "#/lib/teacher-referrals/timeline";
import {
  lastClinicalTeamAt,
  lastClinicalTeamStepAt,
  lastEmergencyReportAt,
  reopenedAfterCare,
} from "./activity";

/**
 * Who reads referrals here. The clinical team works the referrals of its implementer's hubs in the
 * active project. A clinical lead follows the same referrals in the hub they are assigned,
 * read-only. Both see the referrals in seenByClinicalTeam, so a brief not yet sent stays out.
 */
export type ClinicalViewer = "CLINICAL_TEAM" | "CLINICAL_LEAD";

type Scope = { hubs: SQL | undefined };

async function scopeOf(viewer: ClinicalViewer): Promise<Scope> {
  if (viewer === "CLINICAL_LEAD") {
    const clinicalLead = await currentClinicalLead();
    if (!clinicalLead) throw new Error("Unauthorized");
    const hubId = clinicalLead.profile.assignedHubId;
    return { hubs: hubId ? eq(hub.id, hubId) : sql`false` };
  }
  const clinicalTeam = await currentClinicalTeam();
  if (!clinicalTeam) throw new Error("Unauthorized");
  const projectId = await getActiveProjectId();
  return {
    hubs: and(
      eq(hub.implementerId, clinicalTeam.profile.implementerId),
      eq(hub.projectId, projectId),
      isNull(hub.archivedAt),
    ),
  };
}

const TEACHER_UPDATES = sql.raw(
  "'TEACHER_REPLIED', 'REBOOK_REQUESTED', 'CONCERN_RAISED', 'SUPPORT_REQUESTED'",
);

/** Every referral the viewer sees. */
export async function fetchReferralQueue(viewer: ClinicalViewer) {
  const scope = await scopeOf(viewer);
  const e = teacherReferralEvent;
  return db
    .select({
      id: teacherReferral.id,
      reference: teacherReferral.reference,
      status: teacherReferral.status,
      track: queueTrack,
      urgency: teacherReferral.urgency,
      service: teacherReferral.service,
      dueAt: teacherReferral.dueAt,
      firstSeenAt: teacherReferral.firstSeenAt,
      appointmentAt: teacherReferral.appointmentAt,
      studentName: student.studentName,
      schoolId: school.id,
      schoolName: school.schoolName,
      hubId: hub.id,
      hubName: hub.hubName,
      lastTeacherUpdateAt: sql<Date | null>`(
        SELECT max(${e.occurredAt}) FROM ${e}
        WHERE ${e.referralId} = ${teacherReferral.id} AND ${e.actorRole} = 'TEACHER'
          AND (${e.type} IN (${TEACHER_UPDATES}) OR ${e.payload} ->> 'escalatedFrom' IS NOT NULL))`.mapWith(
        teacherReferral.dueAt,
      ),
      lastClinicalTeamAt,
      lastClinicalTeamStepAt,
      lastEmergencyReportAt,
    })
    .from(teacherReferral)
    .innerJoin(school, eq(school.id, teacherReferral.schoolId))
    .innerJoin(hub, eq(hub.id, school.hubId))
    .innerJoin(student, eq(student.id, teacherReferral.studentId))
    .where(and(seenByClinicalTeam, scope.hubs));
}

/** Teachers' requests for Shamiri's support on referrals still open, newest first. */
export async function fetchOpenSupportRequests(viewer: ClinicalViewer) {
  const scope = await scopeOf(viewer);
  const e = teacherReferralEvent;
  const rows = await db
    .select({
      id: e.id,
      requestedAt: e.occurredAt,
      payload: e.payload,
      teacherName: teacher.teacherName,
      referralId: teacherReferral.id,
      reference: teacherReferral.reference,
      status: teacherReferral.status,
      studentName: student.studentName,
      schoolId: school.id,
      schoolName: school.schoolName,
      hubId: hub.id,
      hubName: hub.hubName,
    })
    .from(e)
    .innerJoin(teacherReferral, eq(teacherReferral.id, e.referralId))
    .innerJoin(school, eq(school.id, teacherReferral.schoolId))
    .innerJoin(hub, eq(hub.id, school.hubId))
    .innerJoin(student, eq(student.id, teacherReferral.studentId))
    .leftJoin(teacher, eq(teacher.id, e.actorId))
    .where(
      and(
        eq(e.type, "SUPPORT_REQUESTED"),
        ne(teacherReferral.status, "CLOSED"),
        seenByClinicalTeam,
        scope.hubs,
      ),
    )
    .orderBy(desc(e.occurredAt));
  return rows.map(({ payload, ...row }) => ({
    ...row,
    reason: supportReason(payload),
    note: payloadText(payload, "note"),
  }));
}

// A subquery is null when it finds no row. Drizzle never decodes a null, but `mapWith` types the
// result as the column's type without it.
const orNull = <T>(query: SQL<T>) => query as SQL<T | null>;

/**
 * Every referral the clinical team sees, one row each, for the CSV export. No student name,
 * admission number, parent contact or free text: the reference and the internal IDs lead back to
 * the referral and the student. Counts come from the referral's events in order, because a step
 * repeated after a missed visit is recorded as if it were the first.
 *
 * An emergency after care reopens the referral as new, with a new sent time and no first visit, so
 * a row describes the care since the latest reopen: an earlier episode's steps would contradict it.
 */
export async function fetchReferralExport() {
  const scope = await scopeOf("CLINICAL_TEAM");
  const r = teacherReferral;
  const e = teacherReferralEvent;
  const f = teacherReferralFollowUp;
  const reopened = sql`${e.type} = 'CONCERN_RAISED' AND ${e.fromStatus} = 'CARE_COMPLETED'`;
  const episodeStart = sql`coalesce((SELECT max(${e.occurredAt}) FROM ${e}
    WHERE ${e.referralId} = ${r.id} AND ${reopened}), '-infinity')`;
  const inEpisode = sql`${e.referralId} = ${r.id} AND ${e.occurredAt} >= ${episodeStart}`;
  const firstAt = (status: string) =>
    orNull(
      sql`(SELECT min(${e.occurredAt}) FROM ${e}
      WHERE ${inEpisode} AND ${e.toStatus} = ${status})`.mapWith(e.occurredAt),
    );
  const events = (where: SQL) =>
    sql<number>`(SELECT count(*) FROM ${e} WHERE ${inEpisode} AND ${where})`.mapWith(Number);
  const latestFollowUp = (column: SQL) =>
    sql`(SELECT ${column} FROM ${f} WHERE ${f.referralId} = ${r.id} AND ${f.createdAt} >= ${episodeStart}
      ORDER BY ${f.followUpDate} DESC, ${f.createdAt} DESC LIMIT 1)`;
  return db
    .select({
      id: r.id,
      reference: r.reference,
      studentId: r.studentId,
      schoolName: school.schoolName,
      hubName: hub.hubName,
      origin: r.origin,
      urgency: r.urgency,
      service: r.service,
      parentConsent: r.parentConsent,
      shaStatus: r.shaStatus,
      facilityName: referralFacility.name,
      status: r.status,
      closureOutcome: r.closureOutcome,
      enteredFromPaper: r.enteredFromPaper,
      reopenedAfterCare: sql<boolean>`EXISTS (SELECT 1 FROM ${e}
        WHERE ${e.referralId} = ${r.id} AND ${reopened})`,
      // A referral entered from paper has its first event at the paper's date.
      createdAt: sql<Date>`coalesce((SELECT min(${e.occurredAt}) FROM ${e}
        WHERE ${e.referralId} = ${r.id}), ${r.createdAt})`.mapWith(r.createdAt),
      submittedAt: r.submittedAt,
      acceptedAt: firstAt("ACCEPTED"),
      facilityAssignedAt: firstAt("FACILITY_ASSIGNED"),
      appointmentSetAt: firstAt("APPOINTMENT_SET"),
      firstSeenAt: r.firstSeenAt,
      careCompletedAt: firstAt("CARE_COMPLETED"),
      closedAt: r.closedAt,
      dueAt: r.dueAt,
      infoRequestedAt: r.infoRequestedAt,
      missedVisits: events(sql`${e.toStatus} = 'DID_NOT_ATTEND'`),
      // A booking after a missed visit, or after the teacher asked to rebook. A follow-up visit after
      // the student was seen is booked the same way, and moving a booked time is not a booking.
      rebooks: sql<number>`(SELECT count(*) FROM (
        SELECT ${e.occurredAt} AS at, ${e.payload} ->> 'kind' AS kind,
          lag(${e.occurredAt}) OVER (ORDER BY ${e.occurredAt}, ${e.id}) AS previous
        FROM ${e}
        WHERE ${inEpisode} AND ${e.type} = 'APPOINTMENT_SET'
          AND coalesce(${e.payload} ->> 'kind', 'SET') <> 'CHANGED'
      ) AS booking WHERE kind = 'REBOOKED' OR EXISTS (
        SELECT 1 FROM ${e} WHERE ${e.referralId} = ${r.id} AND ${e.type} = 'REBOOK_REQUESTED'
          AND ${e.occurredAt} > booking.previous AND ${e.occurredAt} < booking.at))`.mapWith(
        Number,
      ),
      // Every facility that differs from the one before it.
      facilityChanges: sql<number>`(SELECT count(*) FROM (
        SELECT ${e.payload} ->> 'facilityId' AS facility,
          lag(${e.payload} ->> 'facilityId') OVER (ORDER BY ${e.occurredAt}, ${e.id}) AS previous
        FROM ${e}
        WHERE ${inEpisode} AND ${e.type} IN ('FACILITY_ASSIGNED', 'FACILITY_CHANGED')
      ) AS assigned WHERE previous IS NOT NULL AND facility IS DISTINCT FROM previous)`.mapWith(
        Number,
      ),
      selfNavigation: events(sql`${e.type} = 'SELF_NAVIGATION'`),
      supportRequests: events(sql`${e.type} = 'SUPPORT_REQUESTED'`),
      followUpDate: orNull(latestFollowUp(sql`${f.followUpDate}`).mapWith(f.followUpDate)),
      followUpAttendance: orNull(
        latestFollowUp(sql`${f.schoolAttendance}`).mapWith(f.schoolAttendance),
      ),
      followUpRating: orNull(latestFollowUp(sql`${f.studentRating}`).mapWith(f.studentRating)),
    })
    .from(r)
    .innerJoin(school, eq(school.id, r.schoolId))
    .innerJoin(hub, eq(hub.id, school.hubId))
    .leftJoin(referralFacility, eq(referralFacility.id, r.facilityId))
    .where(and(seenByClinicalTeam, scope.hubs))
    .orderBy(asc(r.createdAt));
}

export type ExportReferral = Awaited<ReturnType<typeof fetchReferralExport>>[number];

export type SupportRequest = Awaited<ReturnType<typeof fetchOpenSupportRequests>>[number];

export type QueueReferral = Awaited<ReturnType<typeof fetchReferralQueue>>[number];

/** One referral with everything the clinical team needs to work it, or a clinical lead to follow it. */
export async function fetchReferral(referralId: string, viewer: ClinicalViewer) {
  const scope = await scopeOf(viewer);
  const [row] = await db
    .select({
      referral: teacherReferral,
      reopenedAfterCare: reopenedAfterCare(teacherReferral.id),
      student: {
        name: student.studentName,
        admissionNumber: student.admissionNumber,
        form: student.form,
        stream: student.stream,
        gender: student.gender,
      },
      school: { id: school.id, name: school.schoolName },
      hub: { id: hub.id, name: hub.hubName },
      facility: {
        name: referralFacility.name,
        contactName: referralFacility.mentalHealthContactName,
        contactPhone: referralFacility.mentalHealthContactPhone,
      },
      brief: {
        parentScript: teacherReferralBrief.parentScript,
        studentScript: teacherReferralBrief.studentScript,
        warningSigns: teacherReferralBrief.warningSigns,
        doNotDisclose: teacherReferralBrief.doNotDisclose,
        practicalNotes: teacherReferralBrief.practicalNotes,
      },
      clinicalNote: teacherReferralClinicalNote.note,
    })
    .from(teacherReferral)
    .innerJoin(school, eq(school.id, teacherReferral.schoolId))
    .innerJoin(hub, eq(hub.id, school.hubId))
    .innerJoin(student, eq(student.id, teacherReferral.studentId))
    .leftJoin(referralFacility, eq(referralFacility.id, teacherReferral.facilityId))
    .leftJoin(teacherReferralBrief, eq(teacherReferralBrief.referralId, teacherReferral.id))
    .leftJoin(
      teacherReferralClinicalNote,
      eq(teacherReferralClinicalNote.referralId, teacherReferral.id),
    )
    .where(and(eq(teacherReferral.id, referralId), seenByClinicalTeam, scope.hubs));
  if (!row) notFound();

  const [schoolTeacher, facilities, timeline, followUps] = await Promise.all([
    db
      .select({
        name: teacher.teacherName,
        title: teacher.title,
        phone: teacher.cellNumber,
        email: teacher.teacherEmail,
      })
      .from(teacher)
      .where(and(eq(teacher.schoolId, row.school.id), isNull(teacher.archivedAt)))
      .limit(1),
    // The school's hub first, then the project's other hubs.
    db
      .select({
        id: referralFacility.id,
        name: referralFacility.name,
        hubId: hub.id,
        hubName: hub.hubName,
        address: referralFacility.address,
        hours: referralFacility.hours,
        services: referralFacility.services,
        contactName: referralFacility.mentalHealthContactName,
        contactPhone: referralFacility.mentalHealthContactPhone,
      })
      .from(referralFacility)
      .innerJoin(hub, eq(hub.id, referralFacility.hubId))
      .where(and(isNull(referralFacility.archivedAt), scope.hubs))
      .orderBy(sql`${hub.id} <> ${row.hub.id}`, asc(hub.hubName), asc(referralFacility.name)),
    referralTimeline(referralId, "CLINICAL"),
    referralFollowUps(referralId),
  ]);

  return { ...row, teacher: schoolTeacher[0] ?? null, facilities, timeline, followUps };
}

export type ReferralDetail = Awaited<ReturnType<typeof fetchReferral>>;
export type FacilityOption = ReferralDetail["facilities"][number];
