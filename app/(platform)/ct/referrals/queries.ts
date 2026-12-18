import "server-only";

import { and, asc, eq, isNull, sql } from "drizzle-orm";
import { notFound } from "next/navigation";

import { currentClinicalTeam } from "#/app/auth";
import { db } from "#/db/client";
import {
  hub,
  referralFacility,
  school,
  student,
  teacher,
  teacherReferral,
  teacherReferralClinicalNote,
  teacherReferralEvent,
} from "#/db/schema";
import { getActiveProjectId } from "#/lib/active-project-id";
import { queueTrack, seenByClinicalTeam } from "#/lib/teacher-referrals/clinical-team-view";
import { referralFollowUps } from "#/lib/teacher-referrals/follow-ups";
import { referralTimeline } from "#/lib/teacher-referrals/timeline";

async function clinicalTeamScope() {
  const clinicalTeam = await currentClinicalTeam();
  if (!clinicalTeam) throw new Error("Unauthorized");
  const projectId = await getActiveProjectId();
  return and(
    eq(hub.implementerId, clinicalTeam.profile.implementerId),
    eq(hub.projectId, projectId),
    isNull(hub.archivedAt),
  );
}

const TEACHER_UPDATES = sql.raw(
  "'TEACHER_REPLIED', 'REBOOK_REQUESTED', 'CONCERN_RAISED', 'SUPPORT_REQUESTED'",
);

/** Every referral the clinical team sees from the active project's hubs. */
export async function fetchReferralQueue() {
  const scope = await clinicalTeamScope();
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
          AND ${e.type} IN (${TEACHER_UPDATES}))`.mapWith(teacherReferral.dueAt),
      lastClinicalTeamAt: sql<Date | null>`(
        SELECT max(${e.occurredAt}) FROM ${e}
        WHERE ${e.referralId} = ${teacherReferral.id} AND ${e.actorRole} = 'CLINICAL_TEAM')`.mapWith(
        teacherReferral.dueAt,
      ),
    })
    .from(teacherReferral)
    .innerJoin(school, eq(school.id, teacherReferral.schoolId))
    .innerJoin(hub, eq(hub.id, school.hubId))
    .innerJoin(student, eq(student.id, teacherReferral.studentId))
    .where(and(seenByClinicalTeam, scope));
}

export type QueueReferral = Awaited<ReturnType<typeof fetchReferralQueue>>[number];

/** One referral with everything the clinical team needs to work it. */
export async function fetchReferral(referralId: string) {
  const scope = await clinicalTeamScope();
  const [row] = await db
    .select({
      referral: teacherReferral,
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
      clinicalNote: teacherReferralClinicalNote.note,
    })
    .from(teacherReferral)
    .innerJoin(school, eq(school.id, teacherReferral.schoolId))
    .innerJoin(hub, eq(hub.id, school.hubId))
    .innerJoin(student, eq(student.id, teacherReferral.studentId))
    .leftJoin(referralFacility, eq(referralFacility.id, teacherReferral.facilityId))
    .leftJoin(
      teacherReferralClinicalNote,
      eq(teacherReferralClinicalNote.referralId, teacherReferral.id),
    )
    .where(and(eq(teacherReferral.id, referralId), seenByClinicalTeam, scope));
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
      .where(and(isNull(referralFacility.archivedAt), scope))
      .orderBy(sql`${hub.id} <> ${row.hub.id}`, asc(hub.hubName), asc(referralFacility.name)),
    referralTimeline(referralId, "CLINICAL"),
    referralFollowUps(referralId),
  ]);

  return { ...row, teacher: schoolTeacher[0] ?? null, facilities, timeline, followUps };
}

export type ReferralDetail = Awaited<ReturnType<typeof fetchReferral>>;
export type FacilityOption = ReferralDetail["facilities"][number];
