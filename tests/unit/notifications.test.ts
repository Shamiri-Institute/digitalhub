// @vitest-environment node
import { and, eq, inArray } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { db } from "#/db/client";
import type { NotificationType } from "#/db/enums";
import { notifications, ticketEvents, tickets, user } from "#/db/schema";
import {
  listNotificationPage,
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
  // Throwaway people, so marking everything read touches no one else's notifications.
  const people = await db
    .insert(user)
    .values(
      ["creator", "holder", "outsider", "stranger"].map((role) => ({
        name: `Notification test ${role}`,
      })),
    )
    .returning({ id: user.id });
  const ids = people.map((person) => person.id);
  [creator, holder, outsider, stranger] = ids as [string, string, string, string];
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
  await db.delete(user).where(inArray(user.id, [creator, holder, outsider, stranger]));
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
    const escalated = mine.pages.unread.items.find((item) => item.ticketId === ticketId);
    const actor = await db.query.user.findFirst({
      where: (u, { eq }) => eq(u.id, creator),
      columns: { name: true },
    });
    expect(escalated).toMatchObject({
      type: "TICKET_ESCALATED",
      actorName: actor?.name ?? null,
      read: false,
    });
    expect(
      (await listNotifications(holder)).pages.unread.items.map((item) => item.id),
    ).not.toContain(escalated?.id);

    // Someone else marking theirs leaves these alone.
    await markNotificationsRead(holder);
    expect((await listNotifications(outsider)).unread).toBe(mine.unread);

    await markNotificationsRead(outsider);
    const after = await listNotifications(outsider);
    expect(after.unread).toBe(0);
    expect(after.pages.read.items.find((item) => item.id === escalated?.id)?.read).toBe(true);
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
      outsiders.pages.unread.items.find(
        (item) => item.ticketId === ticketId && item.type === "TICKET_CANCELLED",
      )?.read,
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
    expect(theirs.pages.unread.items.map((item) => item.ticketId)).not.toContain(ticketId);
    expect(await notifiedUsers("TICKET_REASSIGNED")).toEqual([stranger]);
  });
});

describe("listNotificationPage", () => {
  it("pages through every notification once, newest first, even when they share a time", async () => {
    // Older than anything else the reader has, so these fill the last pages.
    const createdAt = new Date("2000-01-01T00:00:00.000Z");
    const inserted = await db
      .insert(notifications)
      .values(
        Array.from({ length: 45 }, () => ({
          recipientId: holder,
          type: "TICKET_RESOLVED" as const,
          ticketId,
          actorId: creator,
          createdAt,
        })),
      )
      .returning({ id: notifications.id });

    const seen: string[] = [];
    let page = await listNotificationPage(holder, { view: "unread" });
    seen.push(...page.items.map((item) => item.id));
    while (page.hasEarlier) {
      page = await listNotificationPage(holder, { view: "unread", before: seen.at(-1) });
      seen.push(...page.items.map((item) => item.id));
    }

    const ids = inserted.map((row) => row.id);
    const listed = seen.filter((id) => ids.includes(id));
    expect(new Set(seen).size).toBe(seen.length);
    // Ties fall back to id order, newest id first.
    expect(listed).toEqual(ids.toSorted().reverse());
  });

  it("lists nothing after a notification that is not the reader's", async () => {
    const [theirs] = await db
      .insert(notifications)
      .values({ recipientId: holder, type: "TICKET_STARTED", ticketId, actorId: creator })
      .returning({ id: notifications.id });
    if (!theirs) throw new Error("notification not created");

    expect(await listNotificationPage(outsider, { view: "unread", before: theirs.id })).toEqual({
      items: [],
      hasEarlier: false,
    });
  });
});
