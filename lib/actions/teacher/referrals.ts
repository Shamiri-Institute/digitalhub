"use server";

import { and, desc, eq, isNull, ne, sql } from "drizzle-orm";
import { refresh } from "next/cache";

import { requireTeacher } from "#/app/auth";
import { db } from "#/db/client";
import { caseStatusOptions, TeacherReferralStatus } from "#/db/enums";
import { clinicalScreeningInfo, student, teacherReferral, teacherReferralEvent } from "#/db/schema";
import { ActionError, actionFailure } from "#/lib/actions/action-error";
import {
  initialStatus,
  type NewReferralInput,
  NewReferralSchema,
} from "#/lib/teacher-referrals/form";
import { assertTransition } from "#/lib/teacher-referrals/transitions";
import type { ActionResponse } from "#/types/actions.types";

// A paper form carries a date but no time: it is taken as 08:00 in Kenya on that day.
function paperFormTime(date: string) {
  return new Date(`${date}T08:00:00+03:00`);
}

export async function createReferral(
  data: NewReferralInput,
): Promise<ActionResponse<{ id: string; status: TeacherReferralStatus }>> {
  try {
    const teacher = await requireTeacher();
    if (!teacher.profile.confidentialityAcceptedAt) {
      throw new ActionError("Accept the confidentiality statement first.");
    }
    const referral = NewReferralSchema.parse(data);
    const status = initialStatus(referral);
    assertTransition(null, status, "TEACHER");

    const at =
      referral.enteredFromPaper && referral.paperDate
        ? paperFormTime(referral.paperDate)
        : new Date();
    if (at > new Date()) throw new ActionError("The date on the paper form is in the future.");
    const { schoolId } = teacher.profile;

    const id = await db.transaction(async (tx) => {
      // Locked so that a second submit of the same form waits, then finds this referral open.
      const [pupil] = await tx
        .select({ id: student.id })
        .from(student)
        .where(
          and(
            eq(student.id, referral.studentId),
            eq(student.schoolId, schoolId),
            isNull(student.archivedAt),
            sql`${student.droppedOut} is not true`,
          ),
        )
        .for("update");
      if (!pupil) throw new ActionError("This student is not on your school's register.");

      const [open] = await tx
        .select({ reference: teacherReferral.reference })
        .from(teacherReferral)
        .where(
          and(
            eq(teacherReferral.studentId, pupil.id),
            ne(teacherReferral.status, TeacherReferralStatus.CLOSED),
          ),
        )
        .limit(1);
      if (open) {
        throw new ActionError(`This student already has an open referral, ${open.reference}.`);
      }

      const [kase] = await tx
        .select({ id: clinicalScreeningInfo.id })
        .from(clinicalScreeningInfo)
        .where(
          and(
            eq(clinicalScreeningInfo.studentId, pupil.id),
            ne(clinicalScreeningInfo.caseStatus, caseStatusOptions.Terminated),
          ),
        )
        .orderBy(desc(clinicalScreeningInfo.createdAt))
        .limit(1);

      const [row] = await tx
        .insert(teacherReferral)
        .values({
          origin: "TEACHER",
          enteredFromPaper: referral.enteredFromPaper,
          schoolId,
          studentId: pupil.id,
          caseId: kase?.id ?? null,
          boarding: referral.boarding,
          guardianContact: referral.guardianContact,
          urgency: referral.urgency,
          service: referral.service,
          signs: referral.signs,
          concernNote: referral.concernNote,
          askedAboutSuicide: referral.askedAboutSuicide,
          abuseConcern: referral.abuseConcern,
          reportedToPrincipal: referral.reportedToPrincipal,
          parentMayHarm: referral.parentConsent === "PARENT_MAY_HARM",
          sexualAssault72h: referral.sexualAssault72h,
          principalApproved: referral.principalApproved,
          studentAssent: referral.studentAssent,
          parentConsent: referral.parentConsent,
          consentWitness: referral.consentWitness,
          shaStatus: referral.shaStatus,
          escort: referral.escort,
          followUpDate: new Date(referral.followUpDate),
          selfNavReason: referral.selfNavigating ? referral.selfNavReason : null,
          status,
          submittedAt: status === TeacherReferralStatus.SUBMITTED ? at : null,
        })
        .returning({ id: teacherReferral.id });
      if (!row) throw new Error("The referral insert returned no row");

      await tx.insert(teacherReferralEvent).values({
        referralId: row.id,
        occurredAt: at,
        actorRole: "TEACHER",
        actorId: teacher.profile.id,
        type: status === TeacherReferralStatus.SELF_NAVIGATING ? "SELF_NAVIGATION" : "CREATED",
        audience: "ALL",
        toStatus: status,
      });
      return row.id;
    });

    refresh();
    const message = {
      SUBMITTED:
        referral.urgency === "EMERGENCY"
          ? "Emergency referral recorded. Keep following the emergency steps."
          : "Referral sent to the clinical team",
      CONSENT_PENDING: "Saved as consent pending. It goes to the clinical team once consent is in.",
      SELF_NAVIGATING: "Recorded. Give the student the referral details.",
    }[status];
    return { success: true, message, data: { id, status } };
  } catch (error) {
    return actionFailure(error, "Sorry, could not save the referral.");
  }
}
