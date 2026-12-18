import "server-only";

import { inArray } from "drizzle-orm";

import type { Transaction } from "#/db/client";
import { implementerMember, notifications } from "#/db/schema";
import { captureHandledError } from "#/lib/capture-error";
import {
  eventDefinition,
  type NotificationEvent,
  type SubjectType,
} from "#/lib/notifications/registry";

export type Recipient = { userId: string; membershipId?: number | null };

/**
 * Tells each recipient about an event, inside the transaction of the change it reports, so both
 * commit or neither does. The actor is never told about their own change, and a user listed twice
 * is told once, in the role any of their entries gives.
 */
export async function notify<S extends SubjectType>(
  tx: Transaction,
  input: {
    subjectType: S;
    // shortcut: every subject type today is one record; allow null once a subject-less type (a digest) exists.
    subjectId: string;
    event: NotificationEvent<S> & string;
    actorId: string | null;
    recipients: Recipient[];
  },
) {
  // Callers are typed, but a cast or a removed event must fail here rather than write a row the bell can't show.
  if (!eventDefinition(input.subjectType, input.event)) {
    throw new Error(`Unknown notification event ${input.subjectType}.${input.event}`);
  }

  const recipients = new Map<string, number | null>();
  for (const { userId, membershipId } of input.recipients) {
    if (userId !== input.actorId && !recipients.get(userId)) {
      recipients.set(userId, membershipId ?? null);
    }
  }
  if (recipients.size === 0) return [];

  // A role that isn't the recipient's would fail the insert and roll back the change being reported,
  // so it is dropped and reported instead.
  const membershipIds = [...recipients.values()].filter((id) => id !== null);
  const owners = new Map(
    membershipIds.length === 0
      ? []
      : (
          await tx
            .select({ id: implementerMember.id, userId: implementerMember.userId })
            .from(implementerMember)
            .where(inArray(implementerMember.id, membershipIds))
        ).map((member) => [member.id, member.userId]),
  );
  for (const [userId, membershipId] of recipients) {
    if (membershipId !== null && owners.get(membershipId) !== userId) {
      captureHandledError(
        new Error(`Notification role ${membershipId} is not recipient ${userId}'s`),
        "notifications",
      );
      recipients.set(userId, null);
    }
  }

  return tx
    .insert(notifications)
    .values(
      [...recipients].map(([userId, membershipId]) => ({
        recipientId: userId,
        recipientMembershipId: membershipId,
        actorId: input.actorId,
        subjectType: input.subjectType,
        subjectId: input.subjectId,
        event: input.event,
      })),
    )
    .returning({ id: notifications.id, recipientId: notifications.recipientId });
}
