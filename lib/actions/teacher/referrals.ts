"use server";

import { and, desc, eq, isNull, min, ne, type SQL, sql } from "drizzle-orm";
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
  school,
  student,
  teacherReferral,
  teacherReferralEvent,
  teacherReferralFollowUp,
} from "#/db/schema";
import { ActionError, actionFailure } from "#/lib/actions/action-error";
import { NotFoundError } from "#/lib/auth/require-auth-role";
import {
  closingOutcomes,
  escalation,
  teacherActions,
} from "#/lib/teacher-referrals/follow-through";
import {
  FOLLOW_UP_DAYS,
  initialStatus,
  kenyaDate,
  type NewReferral,
  type NewReferralInput,
  NewReferralSchema,
  paperFormTime,
} from "#/lib/teacher-referrals/form";
import { confirmBlocker, openReferralError } from "#/lib/teacher-referrals/brief";
import { onRegister, schoolActive } from "#/lib/teacher-referrals/case-referral";
import { assertTransition } from "#/lib/teacher-referrals/transitions";
import type { ActionResponse } from "#/types/actions.types";
import {
  type CloseReferral,
  type ConfirmBriefInput,
  ConfirmBriefSchema,
  CloseReferralSchema,
  type EscalateNote,
  EscalateNoteSchema,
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

/** The columns the teacher's form answers. */
function answers(referral: NewReferral) {
  return {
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
  } satisfies Partial<typeof teacherReferral.$inferInsert>;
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
        throw new ActionError(openReferralError(open.reference));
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
          ...answers(referral),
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

type Locked = Pick<
  typeof teacherReferral.$inferSelect,
  "id" | "status" | "submittedAt" | "urgency"
>;

/** The referral, locked, if it belongs to the teacher's school. */
async function lockReferral(tx: Transaction, referralId: string, actor: Actor): Promise<Locked> {
  const [row] = await tx
    .select({
      id: teacherReferral.id,
      status: teacherReferral.status,
      submittedAt: teacherReferral.submittedAt,
      urgency: teacherReferral.urgency,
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
  options: {
    toStatus?: Status;
    payload?: Record<string, string | null>;
    occurredAt?: SQL;
  } = {},
) {
  const moved = options.toStatus !== undefined && options.toStatus !== referral.status;
  return tx.insert(teacherReferralEvent).values({
    referralId: referral.id,
    occurredAt: options.occurredAt,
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

/**
 * Recorded once, the first time the teacher's browser shows the brief. Not recorded while the page
 * renders on the server, where a prefetch would count as opening it. Concurrent loads wait on the
 * referral's lock, so only the first records it.
 */
// no-refresh: the event is for the referral's history; the teacher's page does not change.
export async function recordBriefOpened(referralId: string) {
  return act(
    referralId,
    "Sorry, could not record that you opened the brief.",
    async (tx, referral, actor) => {
      if (referral.status !== "BRIEF_SENT") return "";
      const [opened] = await tx
        .select({ id: teacherReferralEvent.id })
        .from(teacherReferralEvent)
        .where(
          and(
            eq(teacherReferralEvent.referralId, referral.id),
            eq(teacherReferralEvent.type, "BRIEF_OPENED"),
          ),
        )
        .limit(1);
      if (!opened) await recordEvent(tx, referral, actor, "BRIEF_OPENED");
      return "";
    },
  );
}

/** Why a brief can no longer be confirmed, or null. The case is locked against a termination. */
async function staleBrief(tx: Transaction, referralId: string) {
  const [row] = await tx
    .select({
      caseTerminated: sql<boolean>`${clinicalScreeningInfo.caseStatus} = 'Terminated'`,
      onRegister,
      schoolActive,
    })
    .from(teacherReferral)
    .innerJoin(clinicalScreeningInfo, eq(clinicalScreeningInfo.id, teacherReferral.caseId))
    .innerJoin(student, eq(student.id, teacherReferral.studentId))
    .innerJoin(school, eq(school.id, teacherReferral.schoolId))
    .where(eq(teacherReferral.id, referralId))
    .for("share", { of: clinicalScreeningInfo });
  return row ? confirmBlocker(row) : null;
}

/**
 * The teacher confirms the clinical lead's brief with the school's approval and consent, and it
 * goes to the clinical team, waits on consent, or the student goes on their own, as a new
 * referral would.
 */
export async function confirmBrief(referralId: string, data: ConfirmBriefInput) {
  const response = await act(
    referralId,
    "Sorry, could not confirm the brief.",
    async (tx, referral, actor) => {
      assertAction(referral, "confirmBrief");
      const values = ConfirmBriefSchema.parse({ ...data, urgency: referral.urgency });
      // The lead checked these when sending the brief; they may have changed since.
      const blocker = await staleBrief(tx, referral.id);
      if (blocker) throw new ActionError(blocker);
      const protection = values.abuseConcern;
      const status = initialStatus(values);
      assertTransition(referral.status, status, "TEACHER");
      await tx
        .update(teacherReferral)
        .set({
          status,
          principalApproved: values.principalApproved,
          studentAssent: values.studentAssent,
          parentConsent: values.parentConsent,
          consentWitness: values.consentWitness,
          shaStatus: values.shaStatus,
          followUpDate: dateColumn(values.followUpDate),
          escort: values.escort,
          selfNavReason: values.selfNavReason,
          // The deadline starts now, when the clinical team receives the referral.
          submittedAt: status === "SUBMITTED" ? new Date() : null,
          ...(protection && {
            abuseConcern: true,
            parentMayHarm: values.parentConsent === "PARENT_MAY_HARM",
            reportedToPrincipal: values.reportedToPrincipal,
          }),
          // PEP must start within 72 hours: a same-day visit for post-rape care.
          ...(values.sexualAssault72h && {
            sexualAssault72h: true,
            urgency: values.urgency,
            service: "GBV_POST_RAPE_CARE" as const,
          }),
        })
        .where(eq(teacherReferral.id, referral.id));
      await recordEvent(
        tx,
        referral,
        actor,
        status === "SELF_NAVIGATING" ? "SELF_NAVIGATION" : "CONFIRMED",
        { toStatus: status },
      );
      return {
        SUBMITTED: "Brief confirmed and sent to the clinical team",
        CONSENT_PENDING:
          "Saved as consent pending. The clinical team starts work once consent is in.",
        SELF_NAVIGATING: "Recorded. Give the student the referral details.",
      }[status];
    },
  );
  if (response.success) refresh();
  return response;
}

/**
 * The clock stopped when the clinical team asked the school, so the wait is added to the pause
 * whether the school replies or the teacher closes the referral.
 */
const pausedAfterWait = sql`${teacherReferral.pausedFor} + greatest(now() - ${teacherReferral.infoRequestedAt}, interval '0')`;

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
          pausedFor: pausedAfterWait,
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
          ...(referral.status === "INFO_NEEDED" && { pausedFor: pausedAfterWait }),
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

const closedSinceOpened = () =>
  new ActionError("This referral has been closed. Start a new referral for the emergency.");

// An emergency report stays open until the clinical team acts after it. Stamped once the referral
// is locked, not at the transaction's start, so a team step that took the lock first is earlier.
const afterLock = sql`clock_timestamp()`;

const r = teacherReferral;
// due_at is generated as submitted_at plus the urgency's window (an hour for an emergency) plus
// paused_for, so the pause sets an emergency's deadline, which never moves later. A referral sent
// now starts its hour now. A first visit already made keeps the deadline it was measured against.
// A student not yet seen must be seen within the hour, or sooner if already due. Sending ends a
// wait for the school's reply, so the wait is added first, as a reply does. Flagged while the team
// waits on the school, the clock stays stopped and the hour counts from the team's question: the
// reply adds the wait.
const emergencyPause = (send: boolean) => sql`CASE
  WHEN ${r.submittedAt} IS NULL THEN interval '0'
  WHEN ${r.firstSeenAt} IS NOT NULL THEN ${r.dueAt} - ${r.submittedAt} - interval '1 hour'
  ELSE ${
    send
      ? sql`least(
    ${r.dueAt} + greatest(now() - coalesce(${r.infoRequestedAt}, now()), interval '0'),
    now() + interval '1 hour')`
      : sql`least(${r.dueAt}, coalesce(${r.infoRequestedAt}, now()) + interval '1 hour')`
  } - ${r.submittedAt} - interval '1 hour'
END`;

/**
 * The form's answers, keeping what the referral already records: child protection is never undone,
 * as when consent is recorded, and consent, approval and SHA status already given stay as given.
 * The form locks those answers, so it checks the same.
 */
async function escalatedAnswers(tx: Transaction, referralId: string, data: NewReferralInput) {
  const [stored] = await tx
    .select({
      abuseConcern: r.abuseConcern,
      reportedToPrincipal: r.reportedToPrincipal,
      sexualAssault72h: r.sexualAssault72h,
      parentMayHarm: r.parentMayHarm,
      principalApproved: r.principalApproved,
      studentAssent: r.studentAssent,
      parentConsent: r.parentConsent,
      consentWitness: r.consentWitness,
      shaStatus: r.shaStatus,
    })
    .from(r)
    .where(eq(r.id, referralId));
  const values = NewReferralSchema.parse({
    ...data,
    abuseConcern: data.abuseConcern || stored?.abuseConcern === true,
    reportedToPrincipal: data.reportedToPrincipal || stored?.reportedToPrincipal === true,
    sexualAssault72h: data.sexualAssault72h || stored?.sexualAssault72h === true,
    principalApproved: data.principalApproved || stored?.principalApproved === true,
    studentAssent: data.studentAssent || stored?.studentAssent === true,
    parentConsent: stored?.parentMayHarm
      ? "PARENT_MAY_HARM"
      : (stored?.parentConsent ?? data.parentConsent),
    consentWitness: stored?.parentConsent ? stored.consentWitness : data.consentWitness,
    shaStatus: stored?.shaStatus ?? data.shaStatus,
  });
  if (values.urgency !== "EMERGENCY" || values.enteredFromPaper) {
    throw new ActionError("Report the emergency as it happens now.");
  }
  return values;
}

/**
 * An emergency for a student whose referral is open, on that one referral. What happens depends
 * on the referral as it is now, not as the teacher's page showed it: the clinical team may have
 * acted while the teacher wrote.
 * - From the full form, a referral waiting on the teacher goes to the clinical team as an
 *   emergency, with the teacher's updated answers.
 * - One whose care is completed reopens: it goes back to the clinical team as a new emergency,
 *   due within the hour and not yet seen. The finished episode's coordination is cleared (facility,
 *   appointment, onward referral, feedback) and the follow-up is due as an emergency's is. That
 *   episode stays on the timeline.
 * - Otherwise it becomes an emergency and keeps its stage, with the note, or with the teacher's
 *   own words from the full form if the referral was sent meanwhile. A question the team asked
 *   meanwhile stays open for the school to answer.
 */
async function reportEmergency(
  tx: Transaction,
  referral: Locked,
  actor: Actor,
  report: { answers: NewReferralInput } | { note: string },
) {
  if (referral.status === "CLOSED") throw closedSinceOpened();
  const values =
    "answers" in report ? await escalatedAnswers(tx, referral.id, report.answers) : null;
  const note = "note" in report ? EscalateNoteSchema.parse(report).note : values?.concernNote;
  // A referral never sent needs the full form: the note form is shown once it was sent.
  if (!values && referral.submittedAt === null) throw stale();
  const kind = escalation(referral.status);
  const send = values !== null && kind === "SEND";
  const reopen = kind === "REOPEN";
  if (send || reopen) assertTransition(referral.status, "SUBMITTED", "TEACHER");
  await tx
    .update(r)
    .set({
      ...(send && answers(values)),
      // Sent meanwhile: the answers are the clinical team's now, but child protection the
      // teacher has just recorded is never lost (the answers already keep what was stored).
      ...(values &&
        !send && {
          abuseConcern: values.abuseConcern,
          reportedToPrincipal: values.reportedToPrincipal,
          sexualAssault72h: values.sexualAssault72h,
          parentMayHarm: values.parentConsent === "PARENT_MAY_HARM",
        }),
      urgency: "EMERGENCY",
      pausedFor: reopen ? sql`interval '0'` : emergencyPause(send),
      ...(reopen && {
        status: "SUBMITTED",
        submittedAt: sql`now()`,
        firstSeenAt: null,
        facilityId: null,
        facilityHow: null,
        facilityContactPerson: null,
        appointmentAt: null,
        appointmentWith: null,
        appointmentBring: null,
        referredOnwardTo: null,
        feedbackNextStep: null,
        feedbackSchoolSupport: null,
        followUpDate: dateColumn(
          kenyaDate(new Date(Date.now() + FOLLOW_UP_DAYS.EMERGENCY * 86_400_000)),
        ),
      }),
      ...(send && {
        status: "SUBMITTED",
        submittedAt: sql`coalesce(${r.submittedAt}, now())`,
        infoRequest: null,
        infoRequestedAt: null,
      }),
    })
    .where(eq(r.id, referral.id));
  await recordEvent(tx, referral, actor, send ? "SUBMITTED" : "CONCERN_RAISED", {
    toStatus: send || reopen ? "SUBMITTED" : undefined,
    payload: send
      ? { escalatedFrom: referral.urgency }
      : { concern: note ?? null, escalatedFrom: referral.urgency },
    occurredAt: afterLock,
  });
  return "Emergency sent to the clinical team. Keep following the emergency steps.";
}

// no-refresh: the form takes the teacher to the referral, which is rendered fresh. Refreshing the
// form's page could swap it for the other form, as the referral's status has changed.
export async function sendAsEmergency(referralId: string, data: NewReferralInput) {
  return act(referralId, "Sorry, could not send the emergency.", (tx, referral, actor) =>
    reportEmergency(tx, referral, actor, { answers: data }),
  );
}

// no-refresh: as sendAsEmergency.
export async function flagAsEmergency(referralId: string, data: EscalateNote) {
  return act(referralId, "Sorry, could not send the emergency.", (tx, referral, actor) =>
    reportEmergency(tx, referral, actor, { note: data.note }),
  );
}
