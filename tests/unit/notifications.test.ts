// @vitest-environment node
import { and, asc, eq, inArray } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { db } from "#/db/client";
import type { NotificationType } from "#/db/enums";
import { implementerMember, notifications, ticketEvents, tickets, user } from "#/db/schema";
import {
  listNotifications,
  markNotificationsRead,
  markTicketNotificationsRead,
  notifyTicket,
} from "#/lib/notifications";

let creator: string;
let holder: string;
let outsider: string;
// Never on the ticket, so cannot view it.
let stranger: string;
let ticketId: string;

beforeAll(async () => {
  const members = await db
    .selectDistinct({ userId: implementerMember.userId })
    .from(implementerMember)
    .innerJoin(user, eq(user.id, implementerMember.userId))
    .orderBy(asc(implementerMember.userId))
    .limit(4);
  const [a, b, c, d] = members;
  if (!a || !b || !c || !d) throw new Error("Seed the database first");
  creator = a.userId;
  holder = b.userId;
  outsider = c.userId;
  stranger = d.userId;
  const [ticket] = await db
    .insert(tickets)
    .values({
      createdById: creator,
      holderId: holder,
      subject: "Raised by the notification tests",
      description: "Raised by the notification tests.",
      category: "TECH",
    })
    .returning({ id: tickets.id });
  if (!ticket) throw new Error("ticket not created");
  ticketId = ticket.id;
  // Recipients are always on the ticket's events, which is what lets them view it.
  await db.insert(ticketEvents).values([
    { ticketId, kind: "CREATED", actorId: creator, assigneeId: holder },
    { ticketId, kind: "ESCALATED", actorId: holder, assigneeId: outsider, reason: "Test." },
  ]);
});

afterAll(async () => {
  if (!ticketId) return;
  await db.delete(notifications).where(eq(notifications.ticketId, ticketId));
  await db.delete(ticketEvents).where(eq(ticketEvents.ticketId, ticketId));
  await db.delete(tickets).where(inArray(tickets.id, [ticketId]));
});

// The tests run in any order, so each looks only at the type it sends.
async function notifiedUsers(type: NotificationType) {
  const rows = await db
    .select({ recipientId: notifications.recipientId })
    .from(notifications)
    .where(and(eq(notifications.ticketId, ticketId), eq(notifications.type, type)));
  return rows.map((row) => row.recipientId);
}

describe("notifyTicket", () => {
  it("stores one notification per recipient, never the actor's own", async () => {
    await notifyTicket({
      ticketId,
      type: "TICKET_COMMENTED",
      actorId: creator,
      recipientIds: [creator, holder, holder, null],
    });

    expect(await notifiedUsers("TICKET_COMMENTED")).toEqual([holder]);
  });
});

describe("listNotifications and markNotificationsRead", () => {
  it("shows and marks only the reader's own notifications", async () => {
    await notifyTicket({
      ticketId,
      type: "TICKET_ESCALATED",
      actorId: creator,
      recipientIds: [outsider],
    });

    const mine = await listNotifications(outsider);
    const escalated = mine.items.find((item) => item.ticketId === ticketId);
    const actor = await db.query.user.findFirst({
      where: (u, { eq }) => eq(u.id, creator),
      columns: { name: true },
    });
    expect(escalated).toMatchObject({
      type: "TICKET_ESCALATED",
      actorName: actor?.name ?? null,
      read: false,
    });
    expect((await listNotifications(holder)).items.map((item) => item.id)).not.toContain(
      escalated?.id,
    );

    // Someone else marking theirs leaves these alone.
    await markNotificationsRead(holder);
    expect((await listNotifications(outsider)).unread).toBe(mine.unread);

    await markNotificationsRead(outsider);
    const after = await listNotifications(outsider);
    expect(after.unread).toBe(0);
    expect(after.items.find((item) => item.id === escalated?.id)?.read).toBe(true);
  });
});

describe("markTicketNotificationsRead", () => {
  it("marks only the reader's notifications about that ticket", async () => {
    await notifyTicket({
      ticketId,
      type: "TICKET_CANCELLED",
      actorId: creator,
      recipientIds: [holder, outsider],
    });

    expect(await markTicketNotificationsRead(holder, ticketId)).toBeGreaterThan(0);
    expect(await markTicketNotificationsRead(holder, ticketId)).toBe(0);
    const outsiders = await listNotifications(outsider);
    expect(
      outsiders.items.find((item) => item.ticketId === ticketId && item.type === "TICKET_CANCELLED")
        ?.read,
    ).toBe(false);
  });
});

describe("listNotifications", () => {
  it("leaves out tickets the reader can no longer view", async () => {
    await notifyTicket({
      ticketId,
      type: "TICKET_REASSIGNED",
      actorId: creator,
      recipientIds: [stranger],
    });

    const theirs = await listNotifications(stranger);
    expect(theirs.items.map((item) => item.ticketId)).not.toContain(ticketId);
    expect(await notifiedUsers("TICKET_REASSIGNED")).toEqual([stranger]);
  });
});
