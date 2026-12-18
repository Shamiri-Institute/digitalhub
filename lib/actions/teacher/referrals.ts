"use server";

import { and, desc, eq, isNull, min, ne, sql } from "drizzle-orm";
import { refresh } from "next/cache";

import { requireTeacher } from "#/app/auth";
import { db, type Transaction } from "#/db/client";
import {
  caseStatusOptions,
  TeacherReferralStatus,
  type TeacherReferralEventType,
  type TeacherReferralStatus as Status,
} from "#/db/enums";
import {
  clinicalScreeningInfo,
  student,
  teacherReferral,
  teacherReferralEvent,
  teacherReferralFollowUp,
} from "#/db/schema";
import { ActionError, actionFailure } from "#/lib/actions/action-error";
import { NotFoundError } from "#/lib/auth/require-auth-role";
import { closingOutcomes, teacherActions } from "#/lib/teacher-referrals/follow-through";
import {
  initialStatus,
  kenyaDate,
  type NewReferralInput,
  NewReferralSchema,
  paperFormTime,
} from "#/lib/teacher-referrals/form";
import { assertTransition } from "#/lib/teacher-referrals/transitions";
import type { ActionResponse } from "#/types/actions.types";
import {
  type CloseReferral,
  CloseReferralSchema,
  type LogFollowUp,
  LogFollowUpSchema,
  NEXT_DATE_NEEDED,
  type Rebook,
  RebookSchema,
  type RecordConsentInput,
  RecordConsentSchema,
  type Reply,
  ReplySchema,
  type RequestSupport,
  RequestSupportSchema,
} from "./referral-schemas";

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

    const now = new Date();
    const at =
      referral.enteredFromPaper && referral.paperDate
        ? paperFormTime(referral.paperDate, now)
        : now;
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
          selfNavReason: referral.selfNavReason,
          status,
          // The clinical team's deadline runs from now: only the history is backdated from paper.
          submittedAt: status === TeacherReferralStatus.SUBMITTED ? now : null,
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
      CONSENT_PENDING:
        "Saved as consent pending. The clinical team starts work once consent is in.",
      SELF_NAVIGATING: "Recorded. Give the student the referral details.",
    }[status];
    return { success: true, message, data: { id, status } };
  } catch (error) {
    return actionFailure(error, "Sorry, could not save the referral.");
  }
}

type Actor = { teacherId: string; schoolId: string };

async function requireReferringTeacher(): Promise<Actor> {
  const teacher = await requireTeacher();
  if (!teacher.profile.confidentialityAcceptedAt) {
    throw new ActionError("Accept the confidentiality statement first.");
  }
  return { teacherId: teacher.profile.id, schoolId: teacher.profile.schoolId };
}

type Locked = Pick<typeof teacherReferral.$inferSelect, "id" | "status" | "submittedAt">;

/** The referral, locked, if it belongs to the teacher's school. */
async function lockReferral(tx: Transaction, referralId: string, actor: Actor): Promise<Locked> {
  const [row] = await tx
    .select({
      id: teacherReferral.id,
      status: teacherReferral.status,
      submittedAt: teacherReferral.submittedAt,
    })
    .from(teacherReferral)
    .where(and(eq(teacherReferral.id, referralId), eq(teacherReferral.schoolId, actor.schoolId)))
    .for("update");
  if (!row) throw new NotFoundError("Referral");
  return row;
}

// Usually the page was stale: the clinical team moved the referral first.
const stale = () => new ActionError("This referral has changed. Refresh the page and try again.");

/** The teacher can take this action on the referral as it is now. */
function assertAction(referral: Locked, action: ReturnType<typeof teacherActions>[number]) {
  if (!teacherActions(referral.status).includes(action)) throw stale();
}

function recordEvent(
  tx: Transaction,
  referral: Locked,
  actor: Actor,
  type: TeacherReferralEventType,
  options: { toStatus?: Status; payload?: Record<string, string | null> } = {},
) {
  const moved = options.toStatus !== undefined && options.toStatus !== referral.status;
  return tx.insert(teacherReferralEvent).values({
    referralId: referral.id,
    actorRole: "TEACHER",
    actorId: actor.teacherId,
    type,
    audience: "ALL",
    fromStatus: moved ? referral.status : null,
    toStatus: moved ? options.toStatus : null,
    payload: options.payload ?? null,
  });
}

/** Runs `work` on the locked referral in one transaction. `work` returns the toast message. */
async function act(
  referralId: string,
  fallback: string,
  work: (tx: Transaction, referral: Locked, actor: Actor) => Promise<string>,
): Promise<ActionResponse> {
  try {
    const actor = await requireReferringTeacher();
    const message = await db.transaction(async (tx) =>
      work(tx, await lockReferral(tx, referralId, actor), actor),
    );
    return { success: true, message };
  } catch (error) {
    return actionFailure(error, fallback);
  }
}

const dateColumn = (date: string) => new Date(`${date}T00:00:00.000Z`);

export async function recordConsent(referralId: string, data: RecordConsentInput) {
  const response = await act(
    referralId,
    "Sorry, could not record the consent.",
    async (tx, referral, actor) => {
      const values = RecordConsentSchema.parse(data);
      assertAction(referral, "consent");
      assertTransition(referral.status, "SUBMITTED", "TEACHER");
      const protection = values.parentConsent === "PARENT_MAY_HARM";
      await tx
        .update(teacherReferral)
        .set({
          status: "SUBMITTED",
          parentConsent: values.parentConsent,
          consentWitness: values.consentWitness,
          studentAssent: values.studentAssent,
          shaStatus: values.shaStatus,
          // The deadline starts now, when the clinical team receives the referral.
          submittedAt: new Date(),
          ...(protection && { abuseConcern: true, parentMayHarm: true, reportedToPrincipal: true }),
        })
        .where(eq(teacherReferral.id, referral.id));
      await recordEvent(tx, referral, actor, "CONSENT_RECORDED", {
        toStatus: "SUBMITTED",
        payload: { parentConsent: values.parentConsent },
      });
      return "Consent recorded. The referral is with the clinical team.";
    },
  );
  if (response.success) refresh();
  return response;
}

export async function replyToClinicalTeam(referralId: string, data: Reply) {
  const response = await act(
    referralId,
    "Sorry, could not send the reply.",
    async (tx, referral, actor) => {
      const { reply } = ReplySchema.parse(data);
      assertAction(referral, "reply");
      assertTransition(referral.status, "SUBMITTED", "TEACHER");
      // The clock stopped when the clinical team asked: the wait is added to the deadline.
      await tx
        .update(teacherReferral)
        .set({
          status: "SUBMITTED",
          pausedFor: sql`${teacherReferral.pausedFor} + greatest(now() - ${teacherReferral.infoRequestedAt}, interval '0')`,
          infoRequest: null,
          infoRequestedAt: null,
        })
        .where(eq(teacherReferral.id, referral.id));
      await recordEvent(tx, referral, actor, "TEACHER_REPLIED", {
        toStatus: "SUBMITTED",
        payload: { reply },
      });
      return "Reply sent. The deadline is running again.";
    },
  );
  if (response.success) refresh();
  return response;
}

export async function askToRebook(referralId: string, data: Rebook) {
  const response = await act(
    referralId,
    "Sorry, could not send the request.",
    async (tx, referral, actor) => {
      const { reason } = RebookSchema.parse(data);
      assertAction(referral, "rebook");
      assertTransition(referral.status, "ACCEPTED", "TEACHER");
      // Back to the clinical team to arrange the visit again. The deadline is not reset.
      await tx
        .update(teacherReferral)
        .set({
          status: "ACCEPTED",
          facilityId: null,
          facilityHow: null,
          facilityContactPerson: null,
          appointmentAt: null,
          appointmentWith: null,
          appointmentBring: null,
        })
        .where(eq(teacherReferral.id, referral.id));
      await recordEvent(tx, referral, actor, "REBOOK_REQUESTED", {
        toStatus: "ACCEPTED",
        payload: { reason },
      });
      return "Sent. The clinical team will arrange the visit again.";
    },
  );
  if (response.success) refresh();
  return response;
}

const YES_NO: Record<"YES" | "NO" | "NOT_SURE", boolean | null> = {
  YES: true,
  NO: false,
  NOT_SURE: null,
};

export async function logFollowUp(referralId: string, data: LogFollowUp) {
  const response = await act(
    referralId,
    "Sorry, could not save the follow-up.",
    async (tx, referral, actor) => {
      const values = LogFollowUpSchema.parse(data);
      assertAction(referral, "followUp");
      // A referral copied from paper starts on the paper form's date, its first event.
      const [first] = await tx
        .select({ at: min(teacherReferralEvent.occurredAt) })
        .from(teacherReferralEvent)
        .where(eq(teacherReferralEvent.referralId, referral.id));
      if (first?.at && values.date < kenyaDate(first.at)) {
        throw new ActionError("The follow-up date is before the referral was made.");
      }
      // A student who went on their own is not followed by the clinical team.
      const alone = referral.status === "SELF_NAVIGATING";
      if (alone && !values.nextFollowUpDate) {
        throw new ActionError(NEXT_DATE_NEEDED);
      }
      if (values.worried && !referral.submittedAt) {
        throw new ActionError(
          "The clinical team does not follow this referral. If the student is in danger, act on the emergency steps on your home page.",
        );
      }
      await tx.insert(teacherReferralFollowUp).values({
        referralId: referral.id,
        loggedByTeacherId: actor.teacherId,
        type: values.type,
        followUpDate: dateColumn(values.date),
        stillInCare: alone || !values.stillInCare ? null : YES_NO[values.stillInCare],
        seenAtFacility: alone && values.seenAtFacility ? values.seenAtFacility === "YES" : null,
        schoolAttendance: values.schoolAttendance,
        studentRating: values.studentRating && Number(values.studentRating),
        note: values.note,
        concernRaised: values.worried,
      });
      await tx
        .update(teacherReferral)
        .set({
          followUpDate: values.nextFollowUpDate ? dateColumn(values.nextFollowUpDate) : null,
        })
        .where(eq(teacherReferral.id, referral.id));
      if (values.worried) {
        await recordEvent(tx, referral, actor, "CONCERN_RAISED", {
          payload: { concern: values.note },
        });
        return "Follow-up saved. Your concern is flagged for the clinical team.";
      }
      return "Follow-up saved";
    },
  );
  if (response.success) refresh();
  return response;
}

export async function closeReferral(referralId: string, data: CloseReferral) {
  const response = await act(
    referralId,
    "Sorry, could not close the referral.",
    async (tx, referral, actor) => {
      const values = CloseReferralSchema.parse(data);
      assertAction(referral, "close");
      if (!closingOutcomes(referral.status).includes(values.outcome)) {
        throw new ActionError("Choose an outcome that fits this referral.");
      }
      assertTransition(referral.status, "CLOSED", "TEACHER");
      const now = new Date();
      await tx.insert(teacherReferralFollowUp).values({
        referralId: referral.id,
        loggedByTeacherId: actor.teacherId,
        type: "CLOSING",
        followUpDate: dateColumn(kenyaDate(now)),
        schoolAttendance: values.schoolAttendance,
        studentRating: values.studentRating && Number(values.studentRating),
        note: values.note,
      });
      await tx
        .update(teacherReferral)
        .set({
          status: "CLOSED",
          closedAt: now,
          closureOutcome: values.outcome,
          followUpDate: null,
          infoRequestedAt: null,
        })
        .where(eq(teacherReferral.id, referral.id));
      await recordEvent(tx, referral, actor, "CLOSED", {
        toStatus: "CLOSED",
        payload: { outcome: values.outcome },
      });
      return "Referral closed";
    },
  );
  if (response.success) refresh();
  return response;
}

export async function requestShamiriSupport(referralId: string, data: RequestSupport) {
  const response = await act(
    referralId,
    "Sorry, could not send the request.",
    async (tx, referral, actor) => {
      const values = RequestSupportSchema.parse(data);
      assertAction(referral, "support");
      await recordEvent(tx, referral, actor, "SUPPORT_REQUESTED", {
        payload: { reason: values.reason, note: values.note },
      });
      return "Support request sent to the clinical team";
    },
  );
  if (response.success) refresh();
  return response;
}
