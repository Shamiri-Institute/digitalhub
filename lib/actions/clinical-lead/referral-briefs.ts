"use server";

import { and, eq, ne } from "drizzle-orm";
import { refresh } from "next/cache";

import { currentClinicalLead } from "#/app/auth";
import { db } from "#/db/client";
import {
  clinicalScreeningInfo,
  school,
  student,
  teacherReferral,
  teacherReferralBrief,
  teacherReferralClinicalNote,
  teacherReferralEvent,
} from "#/db/schema";
import { ActionError, actionFailure } from "#/lib/actions/action-error";
import { ForbiddenRoleError, NotFoundError } from "#/lib/auth/require-auth-role";
import { briefBlocker } from "#/lib/teacher-referrals/brief";
import { onRegister, schoolActive, schoolHasTeacher } from "#/lib/teacher-referrals/case-referral";
import { assertTransition } from "#/lib/teacher-referrals/transitions";
import type { ActionResponse } from "#/types/actions.types";
import { type ReferralBriefInput, ReferralBriefSchema } from "./referral-brief-schemas";

/**
 * Escalates one of the lead's cases to the school's teacher. The referral waits as a brief until
 * the teacher confirms it. The case keeps its status and holder. A brief cannot be edited: its
 * rows are only ever inserted. Until the teacher confirms it, the lead can withdraw it.
 */
export async function sendReferralBrief(data: ReferralBriefInput): Promise<ActionResponse> {
  try {
    const lead = await currentClinicalLead();
    if (!lead) throw new ForbiddenRoleError("Forbidden: this action requires a clinical lead");
    const brief = ReferralBriefSchema.parse(data);
    assertTransition(null, "BRIEF_SENT", "CLINICAL_LEAD");

    await db.transaction(async (tx) => {
      const [kase] = await tx
        .select({
          id: clinicalScreeningInfo.id,
          studentId: clinicalScreeningInfo.studentId,
          caseStatus: clinicalScreeningInfo.caseStatus,
        })
        .from(clinicalScreeningInfo)
        .where(
          and(
            eq(clinicalScreeningInfo.id, brief.caseId),
            eq(clinicalScreeningInfo.clinicalLeadId, lead.profile.id),
          ),
        )
        // Shared, so that a termination waits for this brief, or this sees the case terminated.
        .for("share");
      if (!kase) throw new NotFoundError("Case");

      // Locked as a teacher's new referral locks it, so that of the two, the second finds the
      // first's referral open. A second submit of this form waits the same way.
      const [pupil] = await tx
        .select({
          id: student.id,
          schoolId: student.schoolId,
          onRegister,
          schoolActive,
          schoolHasTeacher: schoolHasTeacher(student.schoolId),
        })
        .from(student)
        // Joined so that every column is named with its table; only the student row is locked.
        .innerJoin(school, eq(school.id, student.schoolId))
        .where(eq(student.id, kase.studentId))
        .for("update", { of: student });
      if (!pupil?.schoolId) throw new ActionError("This student is not on a school's register.");

      const [open] = await tx
        .select({ reference: teacherReferral.reference })
        .from(teacherReferral)
        .where(and(eq(teacherReferral.studentId, pupil.id), ne(teacherReferral.status, "CLOSED")))
        .limit(1);
      const blocker = briefBlocker({
        caseTerminated: kase.caseStatus === "Terminated",
        onRegister: pupil.onRegister,
        schoolActive: pupil.schoolActive,
        openReferral: open?.reference ?? null,
        schoolHasTeacher: pupil.schoolHasTeacher,
      });
      if (blocker) throw new ActionError(blocker);

      const [row] = await tx
        .insert(teacherReferral)
        .values({
          origin: "CLINICAL_LEAD",
          schoolId: pupil.schoolId,
          studentId: pupil.id,
          caseId: kase.id,
          clinicalLeadId: lead.profile.id,
          urgency: brief.urgency,
          service: brief.service,
          guardianContact: brief.guardianContact,
          status: "BRIEF_SENT",
        })
        .returning({ id: teacherReferral.id });
      if (!row) throw new Error("The referral insert returned no row");

      await tx.insert(teacherReferralBrief).values({
        referralId: row.id,
        parentScript: brief.parentScript,
        studentScript: brief.studentScript,
        warningSigns: brief.warningSigns,
        doNotDisclose: brief.doNotDisclose,
        practicalNotes: brief.practicalNotes,
      });
      if (brief.clinicalNote) {
        await tx
          .insert(teacherReferralClinicalNote)
          .values({ referralId: row.id, note: brief.clinicalNote });
      }
      await tx.insert(teacherReferralEvent).values({
        referralId: row.id,
        actorRole: "CLINICAL_LEAD",
        actorId: lead.profile.id,
        type: "CREATED",
        audience: "ALL",
        toStatus: "BRIEF_SENT",
      });
    });

    refresh();
    return { success: true, message: "Brief sent to the school's teacher" };
  } catch (error) {
    return actionFailure(error, "Sorry, could not send the brief.");
  }
}

/**
 * The lead who holds the case withdraws its brief before the teacher confirms it: the case was
 * terminated, the school or the student left, the teacher cannot act on it, or it was sent by
 * mistake. It closes as "Withdrawn by Shamiri", and the student can be referred again. The holder,
 * not the sender: a case referred on to another lead takes its brief with it.
 */
export async function withdrawBrief(referralId: string): Promise<ActionResponse> {
  try {
    const lead = await currentClinicalLead();
    if (!lead) throw new ForbiddenRoleError("Forbidden: this action requires a clinical lead");
    await db.transaction(async (tx) => {
      // Locked, so that the teacher confirming it at the same moment either goes first and this
      // finds it confirmed, or waits and finds it withdrawn.
      const [brief] = await tx
        .select({ id: teacherReferral.id, status: teacherReferral.status })
        .from(teacherReferral)
        .innerJoin(clinicalScreeningInfo, eq(clinicalScreeningInfo.id, teacherReferral.caseId))
        .where(
          and(
            eq(teacherReferral.id, referralId),
            eq(clinicalScreeningInfo.clinicalLeadId, lead.profile.id),
          ),
        )
        .for("update", { of: teacherReferral });
      if (!brief) throw new NotFoundError("Brief");
      if (brief.status !== "BRIEF_SENT") {
        throw new ActionError("The teacher has already acted on this brief. Refresh the page.");
      }
      assertTransition(brief.status, "CLOSED", "CLINICAL_LEAD");
      await tx
        .update(teacherReferral)
        .set({ status: "CLOSED", closedAt: new Date(), closureOutcome: "BRIEF_WITHDRAWN" })
        .where(eq(teacherReferral.id, brief.id));
      await tx.insert(teacherReferralEvent).values({
        referralId: brief.id,
        actorRole: "CLINICAL_LEAD",
        actorId: lead.profile.id,
        type: "CLOSED",
        audience: "ALL",
        fromStatus: "BRIEF_SENT",
        toStatus: "CLOSED",
        payload: { outcome: "BRIEF_WITHDRAWN" },
      });
    });
    refresh();
    return { success: true, message: "Brief withdrawn" };
  } catch (error) {
    return actionFailure(error, "Sorry, could not withdraw the brief.");
  }
}
