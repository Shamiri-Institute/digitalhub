// @vitest-environment node
import { randomUUID } from "node:crypto";

import { eq, inArray } from "drizzle-orm";
import { afterAll, beforeAll, expect, it } from "vitest";

import { db } from "#/db/client";
import { notifications, ticketEvents, tickets, user } from "#/db/schema";
import { TICKET_ROLES } from "#/lib/actions/ticket/types";
import {
  countUnreadNotifications,
  listNotifications,
  markNotificationsRead,
  markSubjectRead,
  NOTIFICATION_PAGE_SIZE,
} from "#/lib/notifications/inbox";

let reader: string;
let other: string;
let seen: { id: string; visibleId: number };
let hidden: string;
const ticketIds: string[] = [];

async function newTicket(createdById: string, holderId: string) {
  const [ticket] = await db
    .insert(tickets)
    .values({
      createdById,
      holderId,
      subject: "Raised by the notification inbox tests",
      description: "Raised by the notification inbox tests.",
      category: "TECH",
    })
    .returning({ id: tickets.id, visibleId: tickets.visibleId });
  if (!ticket) throw new Error("ticket not created");
  ticketIds.push(ticket.id);
  await db
    .insert(ticketEvents)
    .values({ ticketId: ticket.id, kind: "CREATED", actorId: createdById, assigneeId: holderId });
  return ticket;
}

beforeAll(async () => {
  // New users, so notifications other tests leave behind can't change the counts.
  const created = await db
    .insert(user)
    .values([
      { email: `inbox-reader-${randomUUID()}@example.com` },
      { email: `inbox-other-${randomUUID()}@example.com` },
    ])
    .returning({ id: user.id });
  const [a, b] = created;
  if (!a || !b) throw new Error("users not created");
  reader = a.id;
  other = b.id;
  seen = await newTicket(other, reader);
  // The reader is neither creator nor holder, so can't see this one.
  hidden = (await newTicket(other, other)).id;
});

afterAll(async () => {
  await db.delete(notifications).where(inArray(notifications.subjectId, ticketIds));
  await db.delete(ticketEvents).where(inArray(ticketEvents.ticketId, ticketIds));
  await db.delete(tickets).where(inArray(tickets.id, ticketIds));
  await db.delete(user).where(inArray(user.id, [reader, other]));
});

const viewer = () => ({ userId: reader, membershipId: null, roles: TICKET_ROLES });

function notification(subjectId: string, minutesAgo: number, event = "ESCALATED") {
  return {
    recipientId: reader,
    actorId: other,
    subjectType: "TICKET",
    subjectId,
    event,
    createdAt: new Date(Date.now() - minutesAgo * 60_000),
  };
}

it("lists, counts and marks read only what the reader can see", async () => {
  await db
    .insert(notifications)
    .values([
      ...Array.from({ length: NOTIFICATION_PAGE_SIZE + 1 }, (_, i) => notification(seen.id, i)),
      notification(hidden, 0),
      notification(seen.id, 0, "NO_LONGER_AN_EVENT"),
    ]);

  const first = await listNotifications(viewer());
  expect(first.items).toHaveLength(NOTIFICATION_PAGE_SIZE);
  expect(first.items[0]).toMatchObject({
    ref: `#${seen.visibleId}`,
    title: "Raised by the notification inbox tests",
    line: "escalated a ticket to you",
    readAt: null,
  });
  const times = first.items.map((item) => item.createdAt.getTime());
  expect(times).toEqual(times.toSorted((a, b) => b - a));
  expect(first.next).not.toBeNull();

  const second = await listNotifications(viewer(), first.next ?? undefined);
  expect(second.items).toHaveLength(1);
  expect(second.next).toBeNull();
  const ids = [...first.items, ...second.items].map((item) => item.id);
  expect(new Set(ids).size).toBe(NOTIFICATION_PAGE_SIZE + 1);

  // Neither the hidden ticket's notification nor the unknown event is listed or counted.
  expect(await countUnreadNotifications(viewer())).toBe(NOTIFICATION_PAGE_SIZE + 1);

  await markNotificationsRead(viewer(), { ids: ids.slice(0, 2) });
  expect(await countUnreadNotifications(viewer())).toBe(NOTIFICATION_PAGE_SIZE - 1);
  // Another user can't mark the reader's notifications read.
  await markNotificationsRead({ ...viewer(), userId: other }, { ids });
  expect(await countUnreadNotifications(viewer())).toBe(NOTIFICATION_PAGE_SIZE - 1);

  await markSubjectRead(reader, "TICKET", seen.id);
  expect(await countUnreadNotifications(viewer())).toBe(0);
});

it("refuses a cursor that isn't one of the reader's notifications", async () => {
  const [theirs] = await db
    .insert(notifications)
    .values({ ...notification(seen.id, 0), recipientId: other })
    .returning({ id: notifications.id });
  await expect(listNotifications(viewer(), "notification_gone")).rejects.toThrow("Notification");
  await expect(listNotifications(viewer(), theirs?.id)).rejects.toThrow("Notification");
});

it("marks all read only up to the newest one shown, leaving any that came later", async () => {
  // The other user, on the ticket only they can see, so the other tests' counts stay put.
  const mine = (minutesAgo: number) => ({
    ...notification(hidden, minutesAgo),
    recipientId: other,
    actorId: reader,
  });
  const [older, shown, later] = await db
    .insert(notifications)
    .values([mine(3), mine(2), mine(1)])
    .returning({ id: notifications.id });
  if (!older || !shown || !later) throw new Error("notifications not created");

  await markNotificationsRead({ ...viewer(), userId: other }, { upTo: shown.id });

  const { items } = await listNotifications({
    userId: other,
    membershipId: null,
    roles: TICKET_ROLES,
  });
  const ours = new Set([older.id, shown.id, later.id]);
  const unread = items.filter((item) => ours.has(item.id) && !item.readAt).map((item) => item.id);
  expect(unread).toEqual([later.id]);
});

it("leaves out notifications the user has no role to open", async () => {
  // The other user, on the ticket only they can see, so the other tests' counts stay put.
  await db
    .insert(notifications)
    .values({ ...notification(hidden, 0), recipientId: other, actorId: reader });
  // A teacher has no tickets page, so a ticket notification would open to a 404.
  const asTeacher = { userId: other, membershipId: null, roles: ["TEACHER"] as const };
  const withTicketRoles = { ...asTeacher, roles: TICKET_ROLES };
  expect(await countUnreadNotifications(asTeacher)).toBe(0);
  expect((await listNotifications(asTeacher)).items).toEqual([]);
  expect(await countUnreadNotifications(withTicketRoles)).toBeGreaterThan(0);
});

it("leaves unread what the user's roles hid, when marking all read", async () => {
  // The other user, on the ticket only they can see, so the other tests' counts stay put.
  const [hiddenFromTeacher] = await db
    .insert(notifications)
    .values({ ...notification(hidden, 0), recipientId: other, actorId: reader })
    .returning({ id: notifications.id });
  if (!hiddenFromTeacher) throw new Error("notification not created");
  const asTeacher = { userId: other, membershipId: null, roles: ["TEACHER"] as const };

  await markNotificationsRead(asTeacher, { upTo: hiddenFromTeacher.id });

  const [row] = await db
    .select({ readAt: notifications.readAt })
    .from(notifications)
    .where(eq(notifications.id, hiddenFromTeacher.id));
  expect(row?.readAt).toBeNull();
});
