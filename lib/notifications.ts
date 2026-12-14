// In-app notifications, most also sent by email through Resend once the response is sent. The ticket
// actions call notifyTicket after their transaction commits, so a failure here never undoes a change.

import "server-only";

import { and, desc, eq, inArray, isNotNull, isNull, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { after } from "next/server";

import { db } from "#/db/client";
import type { NotificationType } from "#/db/enums";
import { notifications, tickets, user } from "#/db/schema";
import { env } from "#/env";
import { captureHandledError } from "#/lib/capture-error";
import { constants } from "#/lib/constants";
import { canViewTicket } from "#/lib/ticket-access";
import { renderTicketEmail } from "#/lib/ticket-email";
import { getUserNamesAndRolesById } from "#/lib/ticket-people";

const LISTED_NOTIFICATIONS = 20;
const SEND_TIMEOUT_MS = 10_000;
// Progress the creator may like to see, but not worth an email.
const IN_APP_ONLY: NotificationType[] = ["TICKET_STARTED", "TICKET_PRIORITY_CHANGED"];

export async function notifyTicket({
  ticketId,
  type,
  actorId,
  recipientIds,
}: {
  ticketId: string;
  type: NotificationType;
  /** Never told of their own change. */
  actorId: string;
  recipientIds: (string | null | undefined)[];
}) {
  const recipients = [...new Set(recipientIds)].filter(
    (id): id is string => !!id && id !== actorId,
  );
  if (recipients.length === 0) return;
  // The change has committed, so nothing here may throw back to the caller.
  try {
    await db
      .insert(notifications)
      .values(recipients.map((recipientId) => ({ recipientId, type, ticketId, actorId })));
    const { RESEND_API_KEY: apiKey, EMAIL_FROM: from } = env;
    if (apiKey && from && !IN_APP_ONLY.includes(type)) {
      // Throws outside a request scope, such as in a script.
      after(() => emailTicketNotification({ apiKey, from }, ticketId, type, actorId, recipients));
    }
  } catch (error) {
    console.error("Ticket notifications failed", error);
    captureHandledError(error, "ticket-notifications", { extra: { ticketId, type } });
  }
}

async function emailTicketNotification(
  { apiKey, from }: { apiKey: string; from: string },
  ticketId: string,
  type: NotificationType,
  actorId: string,
  recipientIds: string[],
) {
  try {
    const creator = alias(user, "creator");
    const [[ticket], actorName, people] = await Promise.all([
      db
        .select({
          visibleId: tickets.visibleId,
          subject: tickets.subject,
          category: tickets.category,
          priority: tickets.priority,
          creatorName: creator.name,
        })
        .from(tickets)
        .innerJoin(creator, eq(creator.id, tickets.createdById))
        .where(eq(tickets.id, ticketId)),
      nameOf(actorId),
      db
        .select({ email: user.email })
        .from(user)
        .where(and(inArray(user.id, recipientIds), isNull(user.archivedAt))),
    ]);
    if (!ticket) return;
    const { subject, html, text } = renderTicketEmail({
      type,
      actorName,
      ticket,
      // app/(platform)/tickets/[ticketId] opens it in whichever role the reader is signed in as.
      link: new URL(`/tickets/${ticketId}`, env.BETTER_AUTH_URL ?? constants.NEXT_PUBLIC_APP_URL)
        .href,
    });

    // One email per person, so no recipient sees the others' addresses.
    await Promise.all(
      people.map(async ({ email }) => {
        if (!email) return;
        try {
          const response = await sendEmail(apiKey, { from, to: email, subject, html, text });
          if (!response.ok) {
            const message = `Resend refused a ticket email (${response.status})`;
            // The body can repeat the recipient's address, so it stays out of Sentry.
            console.error(message, await response.text());
            captureHandledError(new Error(message), "ticket-notifications", {
              extra: { ticketId },
            });
          }
        } catch (error) {
          console.error("Sending a ticket email failed", error);
          captureHandledError(error, "ticket-notifications", { extra: { ticketId } });
        }
      }),
    );
  } catch (error) {
    console.error("Sending ticket notification emails failed", error);
    captureHandledError(error, "ticket-notifications", { extra: { ticketId } });
  }
}

/** The first page of unread and of read notifications, the panel's New and Earlier. */
export async function listNotifications(userId: string) {
  const [unreadPage, readPage, unread] = await Promise.all([
    listNotificationPage(userId, { view: "unread" }),
    listNotificationPage(userId, { view: "read" }),
    countUnreadNotifications(userId),
  ]);
  return { unread, pages: { unread: unreadPage, read: readPage } };
}
export type Notifications = Awaited<ReturnType<typeof listNotifications>>;

export type NotificationView = "unread" | "read";

/** A page of the reader's notifications, newest first, after the one with id `before` if given. */
export async function listNotificationPage(
  userId: string,
  { view, before }: { view: NotificationView; before?: string },
) {
  const actor = alias(user, "actor");
  // Compared in SQL: a JS Date drops the microseconds, so rows within its millisecond would be lost.
  const cursor =
    before &&
    db
      .select({ createdAt: notifications.createdAt, id: notifications.id })
      .from(notifications)
      .where(and(eq(notifications.id, before), eq(notifications.recipientId, userId)));
  const rows = await db
    .select({
      id: notifications.id,
      type: notifications.type,
      ticketId: notifications.ticketId,
      ticketVisibleId: tickets.visibleId,
      ticketSubject: tickets.subject,
      actorId: notifications.actorId,
      actorName: actor.name,
      read: sql<boolean>`${notifications.readAt} is not null`,
      createdAt: notifications.createdAt,
    })
    .from(notifications)
    .innerJoin(tickets, eq(tickets.id, notifications.ticketId))
    .leftJoin(actor, eq(actor.id, notifications.actorId))
    .where(
      and(
        eq(notifications.recipientId, userId),
        canViewTicket(userId),
        view === "unread" ? isNull(notifications.readAt) : isNotNull(notifications.readAt),
        cursor ? sql`(${notifications.createdAt}, ${notifications.id}) < (${cursor})` : undefined,
      ),
    )
    .orderBy(desc(notifications.createdAt), desc(notifications.id))
    .limit(LISTED_NOTIFICATIONS + 1);
  const items = rows.slice(0, LISTED_NOTIFICATIONS);
  const people = await getUserNamesAndRolesById([
    ...new Set(items.flatMap((item) => (item.actorId ? [item.actorId] : []))),
  ]);
  return {
    items: items.map(({ actorId, actorName: userName, ...item }) => ({
      ...item,
      actorName: (actorId && people.get(actorId)?.name) || userName,
    })),
    hasEarlier: rows.length > LISTED_NOTIFICATIONS,
  };
}
export type NotificationPage = Awaited<ReturnType<typeof listNotificationPage>>;

// Only tickets the reader can still open, as listNotifications shows.
export async function countUnreadNotifications(userId: string) {
  const [counted] = await db
    .select({ unread: sql<number>`count(*)::int` })
    .from(notifications)
    .innerJoin(tickets, eq(tickets.id, notifications.ticketId))
    .where(
      and(
        eq(notifications.recipientId, userId),
        isNull(notifications.readAt),
        canViewTicket(userId),
      ),
    );
  return counted?.unread ?? 0;
}

export async function markNotificationsRead(userId: string) {
  await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(and(eq(notifications.recipientId, userId), isNull(notifications.readAt)));
}

/** Marks the reader's notifications about one ticket read. Returns how many were unread. */
export async function markTicketNotificationsRead(userId: string, ticketId: string) {
  const marked = await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(
      and(
        eq(notifications.recipientId, userId),
        eq(notifications.ticketId, ticketId),
        isNull(notifications.readAt),
      ),
    )
    .returning({ id: notifications.id });
  return marked.length;
}

async function sendEmail(apiKey: string, body: object) {
  const send = () =>
    fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
    });
  const response = await send();
  if (response.status !== 429) return response;
  // Over Resend's per-second limit: wait as long as it asks, once.
  const wait = Math.min(Number(response.headers.get("retry-after")) || 1, 5);
  await new Promise((resolve) => setTimeout(resolve, wait * 1000));
  return send();
}

/** The name the platform shows for a person: their role profile's, else their account's. */
async function nameOf(userId: string) {
  const [people, account] = await Promise.all([
    getUserNamesAndRolesById([userId]),
    db.query.user.findFirst({ where: (u, { eq }) => eq(u.id, userId), columns: { name: true } }),
  ]);
  return people.get(userId)?.name || account?.name || null;
}
