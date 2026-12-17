import "server-only";

import { and, desc, eq, inArray, isNull, sql } from "drizzle-orm";

import { db } from "#/db/client";
import { notifications } from "#/db/schema";
import { NotFoundError } from "#/lib/auth/require-auth-role";
import {
  canViewSubject,
  eventDefinition,
  type NotificationIcon,
  type NotificationTone,
  type SubjectSummary,
  subjects,
  type SubjectType,
  type Viewer,
} from "#/lib/notifications/registry";
import { getUserNamesAndRolesById } from "#/lib/user-names";

export const NOTIFICATION_PAGE_SIZE = 20;
// The bell shows "99+" past this, so counting further is wasted work on every page.
export const UNREAD_COUNT_CAP = 100;

/** Link to `/notifications/<id>`, which opens `path` in the role the notification was for. */
export type NotificationItem = SubjectSummary & {
  id: string;
  actorName: string | null;
  line: string;
  icon: NotificationIcon;
  tone: NotificationTone;
  readAt: Date | null;
  createdAt: Date;
};

function visibleTo(viewer: Viewer) {
  return and(eq(notifications.recipientId, viewer.userId), canViewSubject(viewer));
}

/**
 * The viewer's notifications, newest first, `NOTIFICATION_PAGE_SIZE` rows at a time. Pass the last
 * page's `next` to get the one after it, and keep going while `next` is set: a page can hold fewer
 * items than rows when a subject is gone.
 */
export async function listNotifications(viewer: Viewer, after?: string) {
  // The cursor is a row id, so paging never compares a JS Date against Postgres' microseconds.
  const cursor = db
    .select({ createdAt: notifications.createdAt, id: notifications.id })
    .from(notifications)
    .where(and(eq(notifications.id, after ?? ""), eq(notifications.recipientId, viewer.userId)));
  const rows = await db
    .select()
    .from(notifications)
    .where(
      and(
        visibleTo(viewer),
        after ? sql`(${notifications.createdAt}, ${notifications.id}) < (${cursor})` : undefined,
      ),
    )
    .orderBy(desc(notifications.createdAt), desc(notifications.id))
    .limit(NOTIFICATION_PAGE_SIZE + 1);
  // An unknown cursor matches no rows and would look like the end of the list. Checked only on an
  // empty page, so paging costs one query.
  if (after && rows.length === 0 && (await cursor).length === 0) {
    throw new NotFoundError("Notification");
  }
  const page = rows.slice(0, NOTIFICATION_PAGE_SIZE);

  const idsByType = new Map<SubjectType, string[]>();
  for (const row of page) {
    if (!row.subjectId || !Object.hasOwn(subjects, row.subjectType)) continue;
    const type = row.subjectType as SubjectType;
    const ids = idsByType.get(type);
    if (ids) ids.push(row.subjectId);
    else idsByType.set(type, [row.subjectId]);
  }
  const [summaries, people] = await Promise.all([
    Promise.all(
      [...idsByType].map(
        async ([type, ids]) => [type, await subjects[type].describe(ids)] as const,
      ),
    ).then((entries) => new Map(entries)),
    getUserNamesAndRolesById([
      ...new Set(page.flatMap((row) => (row.actorId ? [row.actorId] : []))),
    ]),
  ]);

  // A subject deleted since the query ran is left out rather than shown blank.
  const items: NotificationItem[] = page.flatMap((row) => {
    const event = eventDefinition(row.subjectType, row.event);
    const summary = row.subjectId
      ? summaries.get(row.subjectType as SubjectType)?.get(row.subjectId)
      : undefined;
    if (!event || !summary) return [];
    return [
      {
        id: row.id,
        ...summary,
        actorName: row.actorId ? (people.get(row.actorId)?.name ?? null) : null,
        line: event.line,
        icon: event.icon,
        tone: event.tone,
        readAt: row.readAt,
        createdAt: row.createdAt,
      },
    ];
  });
  const last = page.at(-1);
  return { items, next: rows.length > NOTIFICATION_PAGE_SIZE && last ? last.id : null };
}

/** Unread notifications, counted up to `UNREAD_COUNT_CAP`. */
export async function countUnreadNotifications(viewer: Viewer) {
  const unread = db
    .select({ id: notifications.id })
    .from(notifications)
    .where(and(visibleTo(viewer), isNull(notifications.readAt)))
    .limit(UNREAD_COUNT_CAP)
    .as("unread");
  const [row] = await db.select({ count: sql<number>`count(*)::int` }).from(unread);
  return row?.count ?? 0;
}

/**
 * Marks the user's notifications read: the ones given by `ids`, or every one up to and including
 * `upTo`, so a notification that arrived after the list was shown stays unread, or, with neither,
 * all of them.
 */
export async function markNotificationsRead(
  userId: string,
  scope: { ids: string[] } | { upTo?: string },
) {
  const newest = db
    .select({ createdAt: notifications.createdAt, id: notifications.id })
    .from(notifications)
    .where(
      and(
        eq(notifications.id, "upTo" in scope ? (scope.upTo ?? "") : ""),
        eq(notifications.recipientId, userId),
      ),
    );
  await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(
      and(
        eq(notifications.recipientId, userId),
        isNull(notifications.readAt),
        "ids" in scope
          ? inArray(notifications.id, scope.ids)
          : scope.upTo
            ? sql`(${notifications.createdAt}, ${notifications.id}) <= (${newest})`
            : undefined,
      ),
    );
}

/** Marks read the user's notifications about one subject, as when they open it. Returns how many. */
export async function markSubjectRead(userId: string, subjectType: SubjectType, subjectId: string) {
  const marked = await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(
      and(
        eq(notifications.recipientId, userId),
        eq(notifications.subjectType, subjectType),
        eq(notifications.subjectId, subjectId),
        isNull(notifications.readAt),
      ),
    )
    .returning({ id: notifications.id });
  return marked.length;
}
