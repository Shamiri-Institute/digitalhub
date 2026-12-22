import { and, eq } from "drizzle-orm";
import { redirect } from "next/navigation";

import { db } from "#/db/client";
import { notifications } from "#/db/schema";
import { getCachedSession } from "#/lib/auth";
import { activateMembership } from "#/lib/auth/activate-membership";
import { roleHome } from "#/lib/auth/role-home";
import { markNotificationsRead } from "#/lib/notifications/inbox";
import { canViewSubject, subjects, type SubjectType, viewerOf } from "#/lib/notifications/registry";

// Where every notification links: opens its subject in the role it was for, then marks it read.
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  // Opening a notification switches role and marks it read, so a prefetch must not count as one.
  if (request.headers.has("next-router-prefetch")) return new Response(null, { status: 204 });

  const { id } = await params;
  const user = (await getCachedSession())?.user;
  // The proxy sends a request with no session cookie to log in; this catches an expired session.
  if (!user?.id) redirect(`/login?next=${encodeURIComponent(`/notifications/${id}`)}`);

  const viewer = viewerOf(user.id, user);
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
  // A notification whose subject is gone, or that none of the user's roles can open, still gets
  // read (only the user's own are touched) and lands on a page in the shell that says so.
  const unavailable = async () => {
    await markNotificationsRead(viewer, { ids: [id] });
    redirect("/notifications/unavailable");
  };
  if (!notification?.subjectId) return unavailable();
  // canViewSubject only matches registered subject types, so the cast holds.
  const subject = subjects[notification.subjectType as SubjectType];

  // memberships holds only the roles the user can use now, in the active project, most recently
  // used first. The role the notification was for wins; otherwise the active role, unless it has
  // no page for the subject (a teacher has no tickets), when the latest role that has one does.
  const memberships = user.memberships ?? [];
  const opensSubject = (m: (typeof memberships)[number]) =>
    subject.roles.some((role) => role === m.role);
  const target =
    memberships.find((m) => m.id === notification.recipientMembershipId && opensSubject(m)) ??
    (user.activeMembership && opensSubject(user.activeMembership)
      ? user.activeMembership
      : memberships.find(opensSubject));
  // canViewSubject leaves out subjects none of the user's roles can open, so this needs a race.
  if (!target) return unavailable();
  if (target.id !== user.activeMembership?.id) await activateMembership(user.id, target.id);

  await markNotificationsRead(viewer, { ids: [id] });
  redirect(`${roleHome[target.role]}/${subject.path(notification.subjectId)}`);
}
