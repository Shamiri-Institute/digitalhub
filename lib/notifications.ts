// In-app notifications, most also sent by email through Resend once the response is sent. The ticket
// actions call notifyTicket after their transaction commits, so a failure here never undoes a change.

import "server-only";

import { and, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { after } from "next/server";

import { db } from "#/db/client";
import type { NotificationType } from "#/db/enums";
import { notifications, tickets, user } from "#/db/schema";
import { env } from "#/env";
import { constants } from "#/lib/constants";
import { canViewTicket } from "#/lib/ticket-access";
import { renderTicketEmail } from "#/lib/ticket-email";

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
    const [[ticket], actor, people] = await Promise.all([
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
      db.query.user.findFirst({
        where: (u, { eq }) => eq(u.id, actorId),
        columns: { name: true },
      }),
      db
        .select({ email: user.email })
        .from(user)
        .where(and(inArray(user.id, recipientIds), isNull(user.archivedAt))),
    ]);
    if (!ticket) return;
    const { subject, html, text } = renderTicketEmail({
      type,
      actorName: actor?.name ?? null,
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
          const response = await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
            body: JSON.stringify({ from, to: email, subject, html, text }),
            signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
          });
          if (!response.ok) {
            console.error(
              `Resend refused a ticket email (${response.status})`,
              await response.text(),
            );
          }
        } catch (error) {
          console.error("Sending a ticket email failed", error);
        }
      }),
    );
  } catch (error) {
    console.error("Sending ticket notification emails failed", error);
  }
}

export async function listNotifications(userId: string) {
  const actor = alias(user, "actor");
  const [items, unread] = await Promise.all([
    db
      .select({
        id: notifications.id,
        type: notifications.type,
        ticketId: notifications.ticketId,
        ticketVisibleId: tickets.visibleId,
        ticketSubject: tickets.subject,
        actorName: actor.name,
        read: sql<boolean>`${notifications.readAt} is not null`,
        createdAt: notifications.createdAt,
      })
      .from(notifications)
      .innerJoin(tickets, eq(tickets.id, notifications.ticketId))
      .leftJoin(actor, eq(actor.id, notifications.actorId))
      .where(and(eq(notifications.recipientId, userId), canViewTicket(userId)))
      .orderBy(desc(notifications.createdAt))
      .limit(LISTED_NOTIFICATIONS),
    countUnreadNotifications(userId),
  ]);
  return { unread, items };
}
export type Notifications = Awaited<ReturnType<typeof listNotifications>>;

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
