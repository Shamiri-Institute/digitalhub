"use server";

import { and, eq, isNull } from "drizzle-orm";
import { refresh } from "next/cache";

import { currentClinicalTeam } from "#/app/auth";
import { db, type Transaction } from "#/db/client";
import type { TeacherReferralEventType, TeacherReferralStatus as Status } from "#/db/enums";
import { hub, referralFacility, school, teacherReferral, teacherReferralEvent } from "#/db/schema";
import { ActionError, actionFailure } from "#/lib/actions/action-error";
import { getActiveProjectId } from "#/lib/active-project-id";
import { ForbiddenRoleError, NotFoundError } from "#/lib/auth/require-auth-role";
import { seenByClinicalTeam } from "#/lib/teacher-referrals/clinical-team-view";
import { reopenedAfterCare } from "#/lib/teacher-referrals/activity";
import { closingOutcomes, waitingAfterReopen } from "#/lib/teacher-referrals/follow-through";
import { assertTransition } from "#/lib/teacher-referrals/transitions";
import type { ActionResponse } from "#/types/actions.types";
import {
  type Appointment,
  AppointmentSchema,
  type AskForInformation,
  AskForInformationSchema,
  type AssignFacility,
  AssignFacilitySchema,
  type CloseReferral,
  CloseReferralSchema,
  type CoordinationNote,
  CoordinationNoteSchema,
  type Stage,
  StageSchema,
} from "./referral-schemas";

type Actor = { clinicalTeamId: string; implementerId: string; projectId: string };

// Only the clinical team works referrals. Clinical leads can read them but not act on them.
async function requireClinicalTeamActor(): Promise<Actor> {
  const clinicalTeam = await currentClinicalTeam();
  if (!clinicalTeam) {
    throw new ForbiddenRoleError("Forbidden: this action requires the clinical team");
  }
  return {
    clinicalTeamId: clinicalTeam.profile.id,
    implementerId: clinicalTeam.profile.implementerId,
    projectId: await getActiveProjectId(),
  };
}

const hubInScope = (actor: Actor) =>
  and(
    eq(hub.implementerId, actor.implementerId),
    eq(hub.projectId, actor.projectId),
    isNull(hub.archivedAt),
  );

type Locked = Pick<
  typeof teacherReferral.$inferSelect,
  "id" | "reference" | "status" | "facilityId" | "submittedAt" | "firstSeenAt"
>;

/** The referral, locked, if the clinical team sees it and it is from a school in the actor's hubs. */
async function lockReferral(tx: Transaction, referralId: string, actor: Actor): Promise<Locked> {
  const [row] = await tx
    .select({
      id: teacherReferral.id,
      reference: teacherReferral.reference,
      status: teacherReferral.status,
      facilityId: teacherReferral.facilityId,
      submittedAt: teacherReferral.submittedAt,
      firstSeenAt: teacherReferral.firstSeenAt,
    })
    .from(teacherReferral)
    .innerJoin(school, eq(school.id, teacherReferral.schoolId))
    .innerJoin(hub, eq(hub.id, school.hubId))
    .where(and(eq(teacherReferral.id, referralId), seenByClinicalTeam, hubInScope(actor)))
    .for("update", { of: teacherReferral });
  if (!row) throw new NotFoundError("Referral");
  return row;
}

function recordEvent(
  tx: Transaction,
  referral: Locked,
  actor: Actor,
  type: TeacherReferralEventType,
  options: { toStatus?: Status; clinicalOnly?: boolean; payload?: Record<string, string | null> },
) {
  const moved = options.toStatus !== undefined && options.toStatus !== referral.status;
  return tx.insert(teacherReferralEvent).values({
    referralId: referral.id,
    actorRole: "CLINICAL_TEAM",
    actorId: actor.clinicalTeamId,
    type,
    audience: options.clinicalOnly ? "CLINICAL" : "ALL",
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
    const actor = await requireClinicalTeamActor();
    const message = await db.transaction(async (tx) =>
      work(tx, await lockReferral(tx, referralId, actor), actor),
    );
    return { success: true, message };
  } catch (error) {
    return actionFailure(error, fallback);
  }
}

// A move to the status the referral already has is a change within the stage (a new facility, a
// new time), not a transition.
function assertMove(referral: Locked, to: Status) {
  if (referral.status !== to) assertTransition(referral.status, to, "CLINICAL_TEAM");
}

export async function acceptReferral(referralId: string) {
  const response = await act(
    referralId,
    "Sorry, could not accept the referral.",
    async (tx, referral, actor) => {
      assertTransition(referral.status, "ACCEPTED", "CLINICAL_TEAM");
      await tx
        .update(teacherReferral)
        .set({ status: "ACCEPTED" })
        .where(eq(teacherReferral.id, referral.id));
      await recordEvent(tx, referral, actor, "ACCEPTED", { toStatus: "ACCEPTED" });
      return `Accepted ${referral.reference}`;
    },
  );
  if (response.success) refresh();
  return response;
}

export async function askSchoolForInformation(referralId: string, data: AskForInformation) {
  const response = await act(
    referralId,
    "Sorry, could not send the question.",
    async (tx, referral, actor) => {
      const { request } = AskForInformationSchema.parse(data);
      assertTransition(referral.status, "INFO_NEEDED", "CLINICAL_TEAM");
      await tx
        .update(teacherReferral)
        .set({ status: "INFO_NEEDED", infoRequest: request, infoRequestedAt: new Date() })
        .where(eq(teacherReferral.id, referral.id));
      await recordEvent(tx, referral, actor, "INFO_REQUESTED", {
        toStatus: "INFO_NEEDED",
        payload: { request },
      });
      return "Sent to the school. The deadline is paused until they reply.";
    },
  );
  if (response.success) refresh();
  return response;
}

export async function assignFacility(referralId: string, data: AssignFacility) {
  const response = await act(
    referralId,
    "Sorry, could not save the facility.",
    async (tx, referral, actor) => {
      const values = AssignFacilitySchema.parse(data);
      const changing = referral.facilityId !== null;
      if (changing && !values.reason) throw new ActionError("Choose why the facility changes.");
      assertMove(referral, "FACILITY_ASSIGNED");
      const [facility] = await tx
        .select({ id: referralFacility.id, name: referralFacility.name })
        .from(referralFacility)
        .innerJoin(hub, eq(hub.id, referralFacility.hubId))
        .where(
          and(
            eq(referralFacility.id, values.facilityId),
            isNull(referralFacility.archivedAt),
            hubInScope(actor),
          ),
        )
        .for("share", { of: referralFacility });
      if (!facility) throw new NotFoundError("Facility");
      await tx
        .update(teacherReferral)
        .set({
          status: "FACILITY_ASSIGNED",
          facilityId: facility.id,
          facilityHow: values.how,
          facilityContactPerson: values.contactPerson,
          appointmentAt: null,
          appointmentWith: null,
          appointmentBring: null,
        })
        .where(eq(teacherReferral.id, referral.id));
      await recordEvent(tx, referral, actor, changing ? "FACILITY_CHANGED" : "FACILITY_ASSIGNED", {
        toStatus: "FACILITY_ASSIGNED",
        payload: {
          facilityId: facility.id,
          facilityName: facility.name,
          how: values.how,
          contactPerson: values.contactPerson,
          reason: changing ? values.reason : null,
        },
      });
      return `${changing ? "Changed the facility to" : "Assigned"} ${facility.name}`;
    },
  );
  if (response.success) refresh();
  return response;
}

export async function setAppointment(referralId: string, data: Appointment) {
  const response = await act(
    referralId,
    "Sorry, could not save the appointment.",
    async (tx, referral, actor) => {
      const values = AppointmentSchema.parse(data);
      assertMove(referral, "APPOINTMENT_SET");
      const kind =
        referral.status === "APPOINTMENT_SET"
          ? "CHANGED"
          : referral.status === "DID_NOT_ATTEND"
            ? "REBOOKED"
            : "SET";
      await tx
        .update(teacherReferral)
        .set({
          status: "APPOINTMENT_SET",
          appointmentAt: new Date(values.at),
          appointmentWith: values.with,
          appointmentBring: values.bring,
        })
        .where(eq(teacherReferral.id, referral.id));
      await recordEvent(tx, referral, actor, "APPOINTMENT_SET", {
        toStatus: "APPOINTMENT_SET",
        payload: { at: values.at, with: values.with, bring: values.bring, kind },
      });
      return kind === "REBOOKED" ? "Rebooked the appointment" : "Saved the appointment";
    },
  );
  if (response.success) refresh();
  return response;
}

const SEEN: Status[] = ["SEEN", "IN_CARE", "REFERRED_ONWARD", "CARE_COMPLETED"];

export async function updateStage(referralId: string, data: Stage) {
  const response = await act(
    referralId,
    "Sorry, could not update the stage.",
    async (tx, referral, actor) => {
      const values = StageSchema.parse(data);
      if (referral.status === values.stage) {
        throw new ActionError("The referral is already at this stage.");
      }
      assertTransition(referral.status, values.stage, "CLINICAL_TEAM");
      const completed = values.stage === "CARE_COMPLETED";
      await tx
        .update(teacherReferral)
        .set({
          status: values.stage,
          firstSeenAt: referral.firstSeenAt ?? (SEEN.includes(values.stage) ? new Date() : null),
          ...(values.stage === "REFERRED_ONWARD" && { referredOnwardTo: values.referredOnwardTo }),
          ...(completed && {
            feedbackNextStep: values.nextStep,
            feedbackSchoolSupport: values.schoolSupport,
          }),
        })
        .where(eq(teacherReferral.id, referral.id));
      await recordEvent(tx, referral, actor, "STAGE_UPDATED", {
        toStatus: values.stage,
        payload: {
          referredOnwardTo: values.stage === "REFERRED_ONWARD" ? values.referredOnwardTo : null,
          nextStep: completed ? values.nextStep : null,
          schoolSupport: completed ? values.schoolSupport : null,
        },
      });
      return "Updated the stage";
    },
  );
  if (response.success) refresh();
  return response;
}

export async function addCoordinationNote(referralId: string, data: CoordinationNote) {
  const response = await act(
    referralId,
    "Sorry, could not save the note.",
    async (tx, referral, actor) => {
      const { text } = CoordinationNoteSchema.parse(data);
      if (referral.status === "CLOSED") throw new ActionError("This referral is closed.");
      // A referral the team was never sent is read-only to it, apart from closing.
      if (referral.submittedAt === null) {
        throw new ActionError("This referral was not sent to the clinical team.");
      }
      await recordEvent(tx, referral, actor, "NOTE_ADDED", {
        clinicalOnly: true,
        payload: { text },
      });
      return "Saved the note";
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
      const { outcome } = CloseReferralSchema.parse(data);
      const [facts] = await tx
        .select({ reopened: reopenedAfterCare(referral.id) })
        .from(teacherReferral)
        .where(eq(teacherReferral.id, referral.id));
      const afterReopen = waitingAfterReopen({
        firstSeenAt: referral.firstSeenAt,
        reopenedAfterCare: facts?.reopened ?? false,
      });
      const outcomes = closingOutcomes(referral.status, "CLINICAL_TEAM", afterReopen);
      if (!outcomes.includes(outcome)) {
        throw new ActionError("This referral has changed. Refresh the page and try again.");
      }
      await tx
        .update(teacherReferral)
        .set({
          status: "CLOSED",
          closedAt: new Date(),
          closureOutcome: outcome,
          followUpDate: null,
          infoRequestedAt: null,
        })
        .where(eq(teacherReferral.id, referral.id));
      await recordEvent(tx, referral, actor, "CLOSED", {
        toStatus: "CLOSED",
        payload: { outcome },
      });
      return "Referral closed";
    },
  );
  if (response.success) refresh();
  return response;
}
