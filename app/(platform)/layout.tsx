import { currentAdminUser, getCurrentPersonnel, getCurrentUserSession } from "#/app/auth";
import { LayoutClient } from "#/components/layout-client";
import { db } from "#/db/client";
import { ImplementerRole } from "#/db/enums";
import { fetchImplementerPersonnel, isCurrentUserAdmin } from "#/lib/actions/fetch-personnel";
import {
  canManagePayouts,
  canManageSurveys,
  projectsAdministeredBy,
} from "#/lib/auth/admin-access";
import { captureHandledError } from "#/lib/capture-error";
import { listNotifications } from "#/lib/notifications";

async function loadAdminProjects() {
  const session = await getCurrentUserSession();
  if (!session?.user?.id || !(await isCurrentUserAdmin())) {
    return null;
  }
  const userId = session.user.id;
  return db.query.project.findMany({
    where: (p, { inArray }) => inArray(p.id, projectsAdministeredBy(userId)),
    orderBy: (p, { desc }) => desc(p.createdAt),
    columns: { id: true, name: true, visibleId: true },
  });
}

export type AdminProject = NonNullable<Awaited<ReturnType<typeof loadAdminProjects>>>[number];

export default async function PlatformLayout({ children }: { children: React.ReactNode }) {
  const [userSession, isAdminEmail, adminProjects, personnel, notifications] = await Promise.all([
    getCurrentPersonnel(),
    isCurrentUserAdmin(),
    loadAdminProjects(),
    fetchImplementerPersonnel(),
    getCurrentUserSession()
      .then((session) => (session?.user.id ? listNotifications(session.user.id) : null))
      // A failed bell must not take every page down; without notifications the bell hides.
      .catch((error: unknown) => {
        captureHandledError(error, "notifications");
        return null;
      }),
  ]);
  const user = userSession?.session.user ?? null;
  const isAdminUser = isAdminEmail || user?.activeMembership?.role === ImplementerRole.ADMIN;
  // currentAdminUser sends any other role to its own home, so only an admin may call it. For an
  // admin it is the cached profile that getCurrentPersonnel already loaded.
  const adminUser =
    user?.activeMembership?.role === ImplementerRole.ADMIN ? await currentAdminUser() : null;
  const adminTabs = {
    users: adminUser?.profile.isSuperAdmin ?? false,
    surveys: adminUser !== null && canManageSurveys(adminUser.profile),
    payouts: adminUser !== null && canManagePayouts(adminUser.profile),
  };
  return (
    <LayoutClient
      user={user}
      profile={userSession ?? null}
      isAdminUser={isAdminUser}
      adminTabs={adminTabs}
      adminProjects={adminProjects}
      personnel={personnel}
      notifications={notifications}
    >
      {children}
    </LayoutClient>
  );
}
