import { cookies } from "next/headers";
import { after } from "next/server";

import {
  type CurrentPersonnel,
  currentAdminUser,
  getCurrentPersonnel,
  getCurrentUserSession,
} from "#/app/auth";
import { LayoutClient } from "#/components/layout-client";
import { db } from "#/db/client";
import { ImplementerRole } from "#/db/enums";
import { CONSENT_COOKIE } from "#/lib/consent";
import { logConsent } from "#/lib/consent-log";
import { SIDEBAR_COOKIE, sidebarPreference } from "#/lib/sidebar-cookie";
import { fetchImplementerPersonnel, isCurrentUserAdmin } from "#/lib/actions/fetch-personnel";
import {
  canManagePayouts,
  canManageSurveys,
  projectsAdministeredBy,
} from "#/lib/auth/admin-access";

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

/** Where the user works, as the shell names it: the hub, or a teacher's school. */
function workplaceOf(personnel: CurrentPersonnel): string | null {
  if (!personnel) return null;
  const { profile } = personnel;
  if ("assignedHub" in profile) return profile.assignedHub?.hubName ?? null;
  if ("hub" in profile) return profile.hub?.hubName ?? null;
  if ("school" in profile) return profile.school?.schoolName ?? null;
  return null;
}

export type AdminProject = NonNullable<Awaited<ReturnType<typeof loadAdminProjects>>>[number];

export default async function PlatformLayout({ children }: { children: React.ReactNode }) {
  const [userSession, isAdminEmail, adminProjects, personnel] = await Promise.all([
    getCurrentPersonnel(),
    isCurrentUserAdmin(),
    loadAdminProjects(),
    fetchImplementerPersonnel(),
  ]);
  const user = userSession?.session.user ?? null;
  // Logs a choice made before signing in. Not a server action: a request from the page on every
  // load would be one more POST to the page's URL.
  const cookieStore = await cookies();
  const consent = cookieStore.get(CONSENT_COOKIE)?.value;
  const userId = user?.id;
  if (userId && consent) after(() => logConsent(userId, consent));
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
      workplace={workplaceOf(userSession)}
      sidebarPreference={sidebarPreference(cookieStore.get(SIDEBAR_COOKIE)?.value)}
    >
      {children}
    </LayoutClient>
  );
}
