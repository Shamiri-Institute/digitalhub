// @vitest-environment node
import { eq } from "drizzle-orm";
import { expect, it } from "vitest";

import { db, type Transaction } from "#/db/client";
import { notifications } from "#/db/schema";
import { notify } from "#/lib/notifications/notify";
import { rolledBack } from "./fixtures/rolled-back";

function storedRole(tx: Transaction, id: string | undefined) {
  return tx
    .select({ recipientMembershipId: notifications.recipientMembershipId })
    .from(notifications)
    .where(eq(notifications.id, id ?? ""));
}

async function twoMembers() {
  const members = await db.query.implementerMember.findMany({
    columns: { id: true, userId: true },
    limit: 50,
  });
  const first = members[0];
  const second = members.find((m) => m.userId !== first?.userId);
  if (!first || !second) throw new Error("The seed needs two users with memberships");
  return [first, second] as const;
}

it("tells each recipient once, never the actor, in the role given", async () => {
  const [actor, recipient] = await twoMembers();
  await rolledBack(async (tx) => {
    const rows = await notify(tx, {
      subjectType: "TICKET",
      subjectId: "ticket_test",
      event: "ESCALATED",
      actorId: actor.userId,
      recipients: [
        { userId: recipient.userId, membershipId: recipient.id },
        { userId: recipient.userId },
        { userId: actor.userId },
      ],
    });

    expect(rows).toEqual([{ id: expect.any(String), recipientId: recipient.userId }]);
    const stored = await tx
      .select()
      .from(notifications)
      .where(eq(notifications.id, rows[0]?.id ?? ""));
    expect(stored).toEqual([
      expect.objectContaining({
        recipientMembershipId: recipient.id,
        actorId: actor.userId,
        subjectType: "TICKET",
        subjectId: "ticket_test",
        event: "ESCALATED",
        readAt: null,
      }),
    ]);
  });
});

it("writes nothing when the actor is the only recipient", async () => {
  const [actor] = await twoMembers();
  await rolledBack(async (tx) => {
    expect(
      await notify(tx, {
        subjectType: "TICKET",
        subjectId: "ticket_test",
        event: "COMMENTED",
        actorId: actor.userId,
        recipients: [{ userId: actor.userId }],
      }),
    ).toEqual([]);
  });
});

it("rejects an event the registry doesn't list", async () => {
  const [, recipient] = await twoMembers();
  await rolledBack(async (tx) => {
    await expect(
      notify(tx, {
        subjectType: "TICKET",
        subjectId: "ticket_test",
        event: "ARCHIVED" as "ESCALATED",
        actorId: null,
        recipients: [{ userId: recipient.userId }],
      }),
    ).rejects.toThrow("Unknown notification event TICKET.ARCHIVED");
  });
});

it("keeps the role from a later entry for a user listed twice", async () => {
  const [, recipient] = await twoMembers();
  await rolledBack(async (tx) => {
    const rows = await notify(tx, {
      subjectType: "TICKET",
      subjectId: "ticket_test",
      event: "ESCALATED",
      actorId: null,
      recipients: [
        { userId: recipient.userId },
        { userId: recipient.userId, membershipId: recipient.id },
      ],
    });

    expect(rows).toHaveLength(1);
    expect(await storedRole(tx, rows[0]?.id)).toEqual([{ recipientMembershipId: recipient.id }]);
  });
});

it("drops a role that belongs to another user and still notifies", async () => {
  const [other, recipient] = await twoMembers();
  await rolledBack(async (tx) => {
    const rows = await notify(tx, {
      subjectType: "TICKET",
      subjectId: "ticket_test",
      event: "ESCALATED",
      actorId: null,
      recipients: [{ userId: recipient.userId, membershipId: other.id }],
    });

    expect(rows).toEqual([{ id: expect.any(String), recipientId: recipient.userId }]);
    expect(await storedRole(tx, rows[0]?.id)).toEqual([{ recipientMembershipId: null }]);
  });
});
