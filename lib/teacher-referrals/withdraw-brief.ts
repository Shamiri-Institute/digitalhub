import "server-only";

import { and, eq } from "drizzle-orm";

import type { Transaction } from "#/db/client";
import type { ImplementerRole } from "#/db/enums";
import { teacherReferral, teacherReferralEvent } from "#/db/schema";

type Actor = { role: ImplementerRole; profileId: string };

/**
 * Locks the case's brief the teacher has not confirmed, if there is one. Lock it before the case:
 * confirming a brief locks the referral, then the case.
 */
export async function lockPendingBrief(tx: Transaction, caseId: string) {
  const [brief] = await tx
    .select({ id: teacherReferral.id })
    .from(teacherReferral)
    .where(and(eq(teacherReferral.caseId, caseId), eq(teacherReferral.status, "BRIEF_SENT")))
    .for("update");
  return brief ?? null;
}

/** Closes a locked, unconfirmed brief as "Withdrawn by Shamiri". */
export async function closeWithdrawnBrief(tx: Transaction, referralId: string, actor: Actor) {
  await tx
    .update(teacherReferral)
    .set({ status: "CLOSED", closedAt: new Date(), closureOutcome: "BRIEF_WITHDRAWN" })
    .where(eq(teacherReferral.id, referralId));
  await tx.insert(teacherReferralEvent).values({
    referralId,
    actorRole: actor.role,
    actorId: actor.profileId,
    type: "CLOSED",
    audience: "ALL",
    fromStatus: "BRIEF_SENT",
    toStatus: "CLOSED",
    payload: { outcome: "BRIEF_WITHDRAWN" },
  });
}
