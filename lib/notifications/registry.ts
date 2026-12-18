import "server-only";

import { and, eq, exists, inArray, or, sql, type SQL } from "drizzle-orm";

import { db } from "#/db/client";
import { notifications, tickets } from "#/db/schema";
import type { ImplementerRole } from "#/db/enums";
import { TICKET_ROLES } from "#/lib/actions/ticket/types";
import { canViewTicket } from "#/lib/ticket-access";

export type Channel = "inApp";

export type Viewer = {
  userId: string;
  membershipId: number | null;
  /** The roles the user can use now, so a subject none of them can open is left out. */
  roles: readonly ImplementerRole[];
};

/** The viewer a signed-in session describes. */
export function viewerOf(
  userId: string,
  user: { activeMembership?: { id: number }; memberships?: { role: ImplementerRole }[] },
): Viewer {
  return {
    userId,
    membershipId: user.activeMembership?.id ?? null,
    roles: (user.memberships ?? []).map((m) => m.role),
  };
}

export type SubjectSummary = { ref: string; title: string };

/** The bell maps each name to an icon, so this module stays free of client code. */
export type NotificationIcon =
  | "assigned"
  | "escalated"
  | "reassigned"
  | "reopened"
  | "resolved"
  | "started"
  | "priority"
  | "cancelled"
  | "comment";

/** Blue for routine updates, orange for ones that raise urgency, green for done, grey for closed. */
export type NotificationTone = "blue" | "orange" | "green" | "grey";

type EventDefinition = {
  channels: readonly Channel[];
  /** Follows the actor's name in the bell, as in "Jane escalated a ticket to you". */
  line: string;
  icon: NotificationIcon;
  tone: NotificationTone;
};

type SubjectDefinition = {
  /** Whether the viewer can still see the subject of the notifications row in the query. */
  canView: (viewer: Viewer) => SQL;
  /** Below the home of the role the notification was for. */
  path: (id: string) => string;
  /** The roles with a page for this subject, so a link never opens it in a role without one. */
  roles: readonly ImplementerRole[];
  describe: (ids: string[]) => Promise<Map<string, SubjectSummary>>;
  events: Record<string, EventDefinition>;
};

export const subjects = {
  TICKET: {
    canView: ({ userId }) =>
      exists(
        db
          .select({ id: tickets.id })
          .from(tickets)
          .where(and(eq(tickets.id, notifications.subjectId), canViewTicket(userId))),
      ),
    path: (id) => `tickets/${id}`,
    roles: TICKET_ROLES,
    describe: async (ids) => {
      const rows = await db
        .select({ id: tickets.id, visibleId: tickets.visibleId, subject: tickets.subject })
        .from(tickets)
        .where(inArray(tickets.id, ids));
      return new Map(rows.map((row) => [row.id, { ref: `#${row.visibleId}`, title: row.subject }]));
    },
    events: {
      ASSIGNED: {
        channels: ["inApp"],
        line: "assigned you a ticket",
        icon: "assigned",
        tone: "blue",
      },
      ESCALATED: {
        channels: ["inApp"],
        line: "escalated a ticket to you",
        icon: "escalated",
        tone: "orange",
      },
      REASSIGNED: {
        channels: ["inApp"],
        line: "reassigned a ticket to you",
        icon: "reassigned",
        tone: "blue",
      },
      REOPENED: {
        channels: ["inApp"],
        line: "reopened a ticket",
        icon: "reopened",
        tone: "orange",
      },
      RESOLVED: {
        channels: ["inApp"],
        line: "resolved your ticket",
        icon: "resolved",
        tone: "green",
      },
      STARTED: {
        channels: ["inApp"],
        line: "started work on your ticket",
        icon: "started",
        tone: "blue",
      },
      PRIORITY_CHANGED: {
        channels: ["inApp"],
        line: "changed the priority of your ticket",
        icon: "priority",
        tone: "orange",
      },
      CANCELLED: {
        channels: ["inApp"],
        line: "cancelled a ticket",
        icon: "cancelled",
        tone: "grey",
      },
      COMMENTED: {
        channels: ["inApp"],
        line: "commented on a ticket",
        icon: "comment",
        tone: "blue",
      },
    },
  },
} as const satisfies Record<string, SubjectDefinition>;

export type SubjectType = keyof typeof subjects;
export type NotificationEvent<S extends SubjectType> = keyof (typeof subjects)[S]["events"];

/** The registry's entry for a stored row, or undefined for a type or event since removed. */
export function eventDefinition(subjectType: string, event: string): EventDefinition | undefined {
  if (!Object.hasOwn(subjects, subjectType)) return undefined;
  const events: Record<string, EventDefinition> = subjects[subjectType as SubjectType].events;
  return Object.hasOwn(events, event) ? events[event] : undefined;
}

/**
 * Notifications whose subject the viewer can still see and open in one of their roles. Unknown
 * subject types and events never match.
 */
export function canViewSubject(viewer: Viewer) {
  return (
    or(
      ...Object.entries(subjects)
        // A notification the link could open in none of the user's roles would only lead to a 404.
        .filter(([, subject]) => subject.roles.some((role) => viewer.roles.includes(role)))
        .map(([type, subject]) =>
          and(
            eq(notifications.subjectType, type),
            inArray(notifications.event, Object.keys(subject.events)),
            subject.canView(viewer),
          ),
        ),
    ) ?? sql`false`
  );
}
