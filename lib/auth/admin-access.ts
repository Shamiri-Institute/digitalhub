import { and, eq, inArray } from "drizzle-orm";
import { cache } from "react";

import { currentAdminUser } from "#/app/auth";
import { db } from "#/db/client";
import { AdminTeam, ImplementerRole } from "#/db/enums";
import { hub, implementerMember } from "#/db/schema";
import { getActiveProjectId } from "#/lib/active-project-id";
import { getDefaultProjectId } from "#/lib/default-project-id";
import { ForbiddenRoleError, requireAuthRole } from "#/lib/auth/require-auth-role";

/**
 * Guard for actions that only a super admin of the caller's implementer may run. The implementer
 * comes from the session, and the super-admin flag is read from the caller's own admin profile.
 */
export async function requireSuperAdmin() {
  const context = await requireAuthRole(ImplementerRole.ADMIN);
  const { identifier, implementerId } = context;

  const admin = identifier
    ? await db.query.adminUser.findFirst({
        where: (a, { and, eq }) => and(eq(a.id, identifier), eq(a.implementerId, implementerId)),
        columns: { isSuperAdmin: true },
      })
    : undefined;
  if (!admin?.isSuperAdmin) {
    throw new ForbiddenRoleError("Forbidden: this action requires a super admin");
  }

  return context;
}

/** Super admins and admins in the Research team build and manage surveys. */
export function canManageSurveys(admin: { isSuperAdmin: boolean; team: AdminTeam | null }) {
  return admin.isSuperAdmin || admin.team === AdminTeam.RESEARCH;
}

export function canManagePayouts(admin: { isSuperAdmin: boolean; team: AdminTeam | null }) {
  return admin.isSuperAdmin || admin.team === AdminTeam.OPERATIONS;
}

export type AdminScope = { userId: string; implementerId: string; projectId: string };

// Pages and actions share the cached wrappers below, so the session is read once per request.
async function teamScope(
  mayAccess: (admin: { isSuperAdmin: boolean; team: AdminTeam | null }) => boolean,
) {
  const admin = await currentAdminUser();
  const userId = admin?.session.user.id;
  if (!admin || !userId || !mayAccess(admin.profile)) {
    return null;
  }
  return {
    userId,
    implementerId: admin.profile.implementerId,
    projectId: await getActiveProjectId(),
  } satisfies AdminScope;
}

export const surveyScope = cache(() => teamScope(canManageSurveys));
export const payoutScope = cache(() => teamScope(canManagePayouts));

/** For server actions: the survey scope, or a ForbiddenRoleError the action reports. */
export async function requireSurveyScope() {
  const scope = await requireSurveyReadScope();
  await requireCurrentProject(scope.projectId);
  return scope;
}

/** For reads that stay open in past projects, such as downloading a print file. */
export async function requireSurveyReadScope() {
  const scope = await surveyScope();
  if (!scope) {
    throw new ForbiddenRoleError(
      "Forbidden: surveys are managed by super admins and the Research team",
    );
  }
  return scope;
}

export async function requirePayoutScope() {
  const scope = await payoutScope();
  if (!scope) {
    throw new ForbiddenRoleError(
      "Forbidden: payouts are managed by super admins and the Operations team",
    );
  }
  return scope;
}

export const CLOSED_PROJECT_MESSAGE =
  "This project is closed, so it can't be changed. Switch to the current project to make changes.";

/** Writes go only to the current (default) project; once a phase ends, its data is read-only. */
export async function isCurrentProject(projectId: string) {
  return projectId === (await getDefaultProjectId());
}

export async function requireCurrentProject(projectId: string) {
  if (!(await isCurrentProject(projectId))) {
    throw new ForbiddenRoleError(CLOSED_PROJECT_MESSAGE);
  }
}

export function projectsAdministeredBy(userId: string) {
  return db
    .selectDistinct({ id: hub.projectId })
    .from(hub)
    .where(
      inArray(
        hub.implementerId,
        db
          .select({ id: implementerMember.implementerId })
          .from(implementerMember)
          .where(
            and(
              eq(implementerMember.userId, userId),
              eq(implementerMember.role, ImplementerRole.ADMIN),
            ),
          ),
      ),
    );
}
