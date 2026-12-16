import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { cache } from "react";

import { db } from "#/db/client";
import { ImplementerRole } from "#/db/enums";
import { session as sessionTable } from "#/db/schema";
import { roleHome } from "#/lib/auth/role-home";
import type { SessionUser } from "#/lib/auth/session-user";
import { getCachedSession } from "#/lib/auth";

function requireRole(session: { user: SessionUser }, role: ImplementerRole) {
  const membership = session.user.activeMembership;
  if (membership && membership.role !== role) {
    redirect(roleHome[membership.role]);
  }
  return membership;
}

export type CurrentHubCoordinator = Awaited<ReturnType<typeof currentHubCoordinator>>;

export const currentHubCoordinator = cache(async () => {
  const session = await getCurrentUserSession();
  if (!session) {
    return null;
  }
  const membership = requireRole(session, ImplementerRole.HUB_COORDINATOR);
  if (!membership) {
    return null;
  }

  const { identifier } = membership;
  if (!identifier) {
    return null;
  }

  const hubCoordinator = await db.query.hubCoordinator.findFirst({
    where: (hc, { eq }) => eq(hc.id, identifier),
    with: { assignedHub: true },
  });

  if (!hubCoordinator) {
    return null;
  }

  return { profile: hubCoordinator, session };
});

export type CurrentSupervisor = Awaited<ReturnType<typeof currentSupervisor>>;

export const currentSupervisor = cache(async () => {
  const session = await getCurrentUserSession();
  if (!session) {
    return null;
  }
  const membership = requireRole(session, ImplementerRole.SUPERVISOR);
  if (!membership?.identifier) {
    return null;
  }
  const { identifier } = membership;

  const supervisor = await db.query.supervisor.findFirst({
    where: (s, { eq }) => eq(s.id, identifier),
    with: { hub: { columns: { projectId: true, hubName: true } } },
  });

  if (!supervisor) {
    return null;
  }

  return { profile: supervisor, session };
});

export type CurrentFellow = Awaited<ReturnType<typeof currentFellow>>;

export const currentFellow = cache(async () => {
  const session = await getCurrentUserSession();
  if (!session) {
    return null;
  }
  const membership = requireRole(session, ImplementerRole.FELLOW);
  if (!membership?.identifier) {
    return null;
  }
  const { identifier } = membership;

  const fellow = await db.query.fellow.findFirst({
    where: (f, { eq }) => eq(f.id, identifier),
    with: { hub: true },
  });

  if (!fellow) {
    return null;
  }

  return { profile: fellow, session };
});

export type CurrentClinicalLead = Awaited<ReturnType<typeof currentClinicalLead>>;

export const currentClinicalLead = cache(async () => {
  const session = await getCurrentUserSession();
  if (!session) {
    return null;
  }
  const membership = requireRole(session, ImplementerRole.CLINICAL_LEAD);
  if (!membership) {
    return null;
  }

  const { identifier } = membership;
  if (!identifier) {
    return null;
  }

  const clinicalLead = await db.query.clinicalLead.findFirst({
    where: (cl, { eq }) => eq(cl.id, identifier),
    with: {
      assignedHub: true,
    },
  });

  if (!clinicalLead) {
    return null;
  }

  return { profile: clinicalLead, session };
});

export type CurrentClinicalTeam = Awaited<ReturnType<typeof currentClinicalTeam>>;

export const currentClinicalTeam = cache(async () => {
  const session = await getCurrentUserSession();
  if (!session) {
    return null;
  }

  const membership = requireRole(session, ImplementerRole.CLINICAL_TEAM);
  if (!membership) {
    return null;
  }

  const { identifier } = membership;
  if (!identifier) {
    return null;
  }

  const clinicalTeam = await db.query.clinicalTeam.findFirst({
    where: (ct, { eq }) => eq(ct.id, identifier),
    with: {
      assignedHub: true,
      implementer: true,
    },
  });

  if (!clinicalTeam) {
    return null;
  }

  return {
    profile: clinicalTeam,
    session,
  };
});

export type CurrentTeacher = Awaited<ReturnType<typeof currentTeacher>>;

export const currentTeacher = cache(async () => {
  const session = await getCurrentUserSession();
  if (!session) {
    return null;
  }
  const membership = requireRole(session, ImplementerRole.TEACHER);
  if (!membership?.identifier) {
    return null;
  }
  const { identifier } = membership;

  const teacher = await db.query.teacher.findFirst({
    where: (t, { eq }) => eq(t.id, identifier),
    with: { school: { columns: { id: true, schoolName: true, hubId: true } } },
  });

  if (!teacher || teacher.implementerId !== membership.implementerId) {
    return null;
  }

  return { profile: teacher, session };
});

/**
 * The signed-in teacher for /teacher pages. Another role goes to its own home. A teacher whose
 * profile cannot be loaded is signed out with an error: sending them to /login would bounce them
 * straight back here, because /login sends a signed-in user to their role's home.
 */
export async function requireTeacher() {
  const session = await getCurrentUserSession();
  const userId = session?.user.id;
  if (!userId) redirect("/login");
  const activeMembership = session?.user.activeMembership;
  const role = activeMembership?.role;
  if (role !== ImplementerRole.TEACHER) redirect(role ? roleHome[role] : "/login");
  const teacher = await currentTeacher();
  if (!teacher) {
    return signOutWithError(
      userId,
      "Your teacher profile could not be loaded. Please contact your clinical lead.",
    );
  }
  return teacher;
}

export type CurrentAdminUser = Awaited<ReturnType<typeof currentAdminUser>>;

export const currentAdminUser = cache(async () => {
  const session = await getCurrentUserSession();
  if (!session) {
    return null;
  }

  const membership = requireRole(session, ImplementerRole.ADMIN);
  if (!membership) {
    return null;
  }

  const { identifier } = membership;
  if (!identifier) {
    return null;
  }

  const adminUser = await db.query.adminUser.findFirst({
    where: (a, { eq }) => eq(a.id, identifier),
  });

  if (!adminUser) {
    return null;
  }

  // The profile must belong to the membership's implementer, so a membership never resolves to
  // another implementer's admin profile.
  if (adminUser.implementerId !== membership.implementerId) {
    return null;
  }

  return { profile: adminUser, session };
});

async function signOutWithError(userId: string, message: string): Promise<never> {
  await db.delete(sessionTable).where(eq(sessionTable.userId, userId));
  redirect(`/login?error=${encodeURIComponent(message)}`);
}

export async function getCurrentUserSession() {
  const session = await getCachedSession();
  if (!session?.user.id) {
    return null;
  }

  if (!session.user.activeMembership) {
    return signOutWithError(session.user.id, "No active membership for this account");
  }

  return session;
}

export type CurrentPersonnel = Awaited<ReturnType<typeof getCurrentPersonnel>>;

/**
 * The signed-in user's own profile, for the profile dialog in the platform layout. It shares the
 * cached loader the page itself calls, and drops the relations the dialog never reads, so the
 * layout does not send them to the browser.
 */
export const getCurrentPersonnel = cache(async () => {
  const session = await getCurrentUserSession();
  switch (session?.user.activeMembership?.role) {
    case ImplementerRole.SUPERVISOR:
      return currentSupervisor();
    case ImplementerRole.HUB_COORDINATOR: {
      const coordinator = await currentHubCoordinator();
      return (
        coordinator && {
          session: coordinator.session,
          profile: {
            ...coordinator.profile,
            assignedHub: coordinator.profile.assignedHub && {
              hubName: coordinator.profile.assignedHub.hubName,
            },
          },
        }
      );
    }
    case ImplementerRole.FELLOW:
      return currentFellow();
    case ImplementerRole.CLINICAL_LEAD:
      return currentClinicalLead();
    case ImplementerRole.CLINICAL_TEAM:
      return currentClinicalTeam();
    case ImplementerRole.TEACHER:
      return currentTeacher();
    case ImplementerRole.ADMIN:
      return currentAdminUser();
    default:
      return null;
  }
});
