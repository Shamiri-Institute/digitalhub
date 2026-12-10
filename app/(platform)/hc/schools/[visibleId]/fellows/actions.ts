"use server";

import { and, eq } from "drizzle-orm";
import { refresh } from "next/cache";

import { db } from "#/db/client";
import { ImplementerRole } from "#/db/enums";
import { fellow } from "#/db/schema";
import { actionFailure, ActionError } from "#/lib/actions/action-error";
import { requireHubRole } from "#/lib/auth/require-hub-role";

export async function assignFellowSupervisor({
  fellowId,
  supervisorId,
}: {
  fellowId: string;
  supervisorId: string;
}) {
  try {
    const { hubId: coordinatorHubId } = await requireHubRole(ImplementerRole.HUB_COORDINATOR);
    const supervisorInCoordinatorHub = await db.query.supervisor.findFirst({
      where: (s, { and, eq }) => and(eq(s.id, supervisorId), eq(s.hubId, coordinatorHubId)),
      columns: { supervisorName: true, droppedOut: true },
    });
    if (!supervisorInCoordinatorHub) {
      throw new ActionError("Supervisor not found");
    }
    if (supervisorInCoordinatorHub.droppedOut) {
      throw new ActionError(
        `${supervisorInCoordinatorHub.supervisorName} has dropped out, so they cannot be assigned.`,
      );
    }

    const [updated] = await db
      .update(fellow)
      .set({ supervisorId })
      .where(and(eq(fellow.id, fellowId), eq(fellow.hubId, coordinatorHubId)))
      .returning({ fellowName: fellow.fellowName });
    if (!updated) {
      throw new ActionError(`Fellow ${fellowId} not found`);
    }
    refresh();
    return {
      success: true,
      message: `Successfully assigned ${updated.fellowName} to ${supervisorInCoordinatorHub.supervisorName ?? "supervisor"}.`,
    };
  } catch (error: unknown) {
    const { message } = actionFailure(error, "Something went wrong assigning a supervisor");
    // The fellows table's select reads `error`, the assign dialog reads `message`.
    return { success: false, message, error: message };
  }
}
