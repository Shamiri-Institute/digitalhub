import "server-only";

import { and, eq } from "drizzle-orm";

import { db } from "#/db/client";
import { hub, referralFacility, student, teacherReferral, teacherReferralBrief } from "#/db/schema";
import { referralFollowUps } from "#/lib/teacher-referrals/follow-ups";
import { referralTimeline } from "#/lib/teacher-referrals/timeline";
import { lastClinicalTeamStepAt, lastEmergencyReportAt } from "#/lib/teacher-referrals/activity";

// Teachers read these. Every column is named, so a clinical column added later is not sent to a
// teacher by default: the clinical note and the coordination notes are never selected here.

export async function fetchHubName(hubId: string | null) {
  if (!hubId) return null;
  const [row] = await db.select({ name: hub.hubName }).from(hub).where(eq(hub.id, hubId));
  return row?.name ?? null;
}

/** The school's referrals, for its teacher's home page and list. */
export function fetchSchoolReferrals(schoolId: string) {
  return db
    .select({
      id: teacherReferral.id,
      reference: teacherReferral.reference,
      origin: teacherReferral.origin,
      status: teacherReferral.status,
      urgency: teacherReferral.urgency,
      service: teacherReferral.service,
      createdAt: teacherReferral.createdAt,
      submittedAt: teacherReferral.submittedAt,
      dueAt: teacherReferral.dueAt,
      firstSeenAt: teacherReferral.firstSeenAt,
      infoRequestedAt: teacherReferral.infoRequestedAt,
      closedAt: teacherReferral.closedAt,
      followUpDate: teacherReferral.followUpDate,
      appointmentAt: teacherReferral.appointmentAt,
      studentName: student.studentName,
      form: student.form,
      stream: student.stream,
      facilityName: referralFacility.name,
    })
    .from(teacherReferral)
    .innerJoin(student, eq(student.id, teacherReferral.studentId))
    .leftJoin(referralFacility, eq(referralFacility.id, teacherReferral.facilityId))
    .where(eq(teacherReferral.schoolId, schoolId));
}

export type SchoolReferral = Awaited<ReturnType<typeof fetchSchoolReferrals>>[number];

/** One of the school's referrals, as its teacher sees it, or null. */
export async function fetchTeacherReferral(schoolId: string, referralId: string) {
  const r = teacherReferral;
  const [row] = await db
    .select({
      referral: {
        id: r.id,
        reference: r.reference,
        origin: r.origin,
        enteredFromPaper: r.enteredFromPaper,
        status: r.status,
        urgency: r.urgency,
        service: r.service,
        createdAt: r.createdAt,
        boarding: r.boarding,
        guardianContact: r.guardianContact,
        signs: r.signs,
        concernNote: r.concernNote,
        askedAboutSuicide: r.askedAboutSuicide,
        abuseConcern: r.abuseConcern,
        reportedToPrincipal: r.reportedToPrincipal,
        parentMayHarm: r.parentMayHarm,
        sexualAssault72h: r.sexualAssault72h,
        principalApproved: r.principalApproved,
        studentAssent: r.studentAssent,
        parentConsent: r.parentConsent,
        consentWitness: r.consentWitness,
        shaStatus: r.shaStatus,
        escort: r.escort,
        followUpDate: r.followUpDate,
        appointmentAt: r.appointmentAt,
        appointmentWith: r.appointmentWith,
        appointmentBring: r.appointmentBring,
        referredOnwardTo: r.referredOnwardTo,
        infoRequest: r.infoRequest,
        feedbackNextStep: r.feedbackNextStep,
        feedbackSchoolSupport: r.feedbackSchoolSupport,
        closureOutcome: r.closureOutcome,
        submittedAt: r.submittedAt,
        dueAt: r.dueAt,
        firstSeenAt: r.firstSeenAt,
        lastClinicalTeamStepAt,
        lastEmergencyReportAt,
        closedAt: r.closedAt,
      },
      student: {
        id: student.id,
        name: student.studentName,
        admissionNumber: student.admissionNumber,
        form: student.form,
        stream: student.stream,
      },
      facility: {
        name: referralFacility.name,
        address: referralFacility.address,
        hours: referralFacility.hours,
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
    })
    .from(r)
    .innerJoin(student, eq(student.id, r.studentId))
    .leftJoin(referralFacility, eq(referralFacility.id, r.facilityId))
    .leftJoin(teacherReferralBrief, eq(teacherReferralBrief.referralId, r.id))
    .where(and(eq(r.id, referralId), eq(r.schoolId, schoolId)));
  if (!row) return null;
  const [timeline, followUps] = await Promise.all([
    referralTimeline(row.referral.id, "TEACHER"),
    referralFollowUps(row.referral.id),
  ]);
  return { ...row, timeline, followUps };
}

export type TeacherReferral = NonNullable<Awaited<ReturnType<typeof fetchTeacherReferral>>>;
