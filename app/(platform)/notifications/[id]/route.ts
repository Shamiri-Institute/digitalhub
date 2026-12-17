import { and, eq } from "drizzle-orm";
import { notFound, redirect } from "next/navigation";

import { db } from "#/db/client";
import { implementerMember, notifications } from "#/db/schema";
import { getCachedSession } from "#/lib/auth";
import { roleHome } from "#/lib/auth/role-home";
import { markNotificationsRead } from "#/lib/notifications/inbox";
import { canViewSubject, subjects, type SubjectType } from "#/lib/notifications/registry";

// Where every notification links: opens its subject in the role it was for, then marks it read.
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  // Opening a notification switches role and marks it read, so a prefetch must not count as one.
  if (request.headers.has("next-router-prefetch")) return new Response(null, { status: 204 });

  const { id } = await params;
  const user = (await getCachedSession())?.user;
  // The proxy sends a request with no session cookie to log in; this catches an expired session.
  if (!user?.id) redirect(`/login?next=${encodeURIComponent(`/notifications/${id}`)}`);

  const viewer = { userId: user.id, membershipId: user.activeMembership?.id ?? null };
  const [notification] = await db
    .select({
      subjectType: notifications.subjectType,
      subjectId: notifications.subjectId,
      recipientMembershipId: notifications.recipientMembershipId,
    })
    .from(notifications)
    .where(
      and(eq(notifications.id, id), eq(notifications.recipientId, user.id), canViewSubject(viewer)),
    );
  if (!notification?.subjectId) notFound();

  // memberships holds only the roles the user can use now, in the active project, so a role they
  // lost or one in another project opens the subject in their current role instead.
  const target = user.memberships?.find((m) => m.id === notification.recipientMembershipId);
  const role = (target ?? user.activeMembership)?.role;
  if (!role) redirect("/");
  if (target && target.id !== user.activeMembership?.id) {
    // The session treats the most recently updated membership as the active one.
    await db
      .update(implementerMember)
      .set({ updatedAt: new Date() })
      .where(eq(implementerMember.id, target.id));
  }

  await markNotificationsRead(user.id, [id]);
  // canViewSubject only matches registered subject types, so the cast holds.
  const path = subjects[notification.subjectType as SubjectType].path(notification.subjectId);
  redirect(`${roleHome[role]}/${path}`);
}
