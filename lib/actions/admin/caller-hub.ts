import { and, eq } from "drizzle-orm";

import type { Transaction } from "#/db/client";
import { hub, project } from "#/db/schema";
import { getActiveProjectId } from "#/lib/active-project-id";
import { CLOSED_PROJECT_MESSAGE } from "#/lib/auth/admin-access";
import { ForbiddenRoleError } from "#/lib/auth/require-auth-role";
import { AdminActionError } from "./action-error";

export async function lockCallerHub(tx: Transaction, hubId: string, implementerId: string) {
  const activeProjectId = await getActiveProjectId();
  // Locks the project row too, so the current project cannot change before the transaction ends;
  // "no key update" still lets other transactions insert rows that reference the hub or project.
  const [callerHub] = await tx
    .select({
      id: hub.id,
      hubName: hub.hubName,
      projectId: hub.projectId,
      isCurrentProject: project.isDefault,
    })
    .from(hub)
    .innerJoin(project, eq(project.id, hub.projectId))
    .where(
      and(
        eq(hub.id, hubId),
        eq(hub.implementerId, implementerId),
        eq(hub.projectId, activeProjectId),
      ),
    )
    .for("no key update");
  if (!callerHub) {
    throw new AdminActionError("Hub not found");
  }
  if (!callerHub.isCurrentProject) {
    throw new ForbiddenRoleError(CLOSED_PROJECT_MESSAGE);
  }
  return callerHub;
}
