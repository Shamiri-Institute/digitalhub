"use server";

import { and, eq, isNull, sql } from "drizzle-orm";
import { refresh } from "next/cache";

import { db } from "#/db/client";
import { ImplementerRole } from "#/db/enums";
import { teacher } from "#/db/schema";
import { actionFailure } from "#/lib/actions/action-error";
import { NotFoundError, requireAuthRole } from "#/lib/auth/require-auth-role";
import type { ActionResponse } from "#/types/actions.types";

export async function acceptConfidentiality(): Promise<ActionResponse> {
  try {
    const { identifier } = await requireAuthRole(ImplementerRole.TEACHER);
    if (!identifier) throw new NotFoundError("Teacher");
    // Keeps the first acceptance's time when the statement is accepted again from another tab.
    await db
      .update(teacher)
      .set({ confidentialityAcceptedAt: sql`now()` })
      .where(and(eq(teacher.id, identifier), isNull(teacher.confidentialityAcceptedAt)));
    refresh();
    return { success: true, message: "Thank you. You can now use the platform." };
  } catch (error) {
    return actionFailure(error, "Sorry, could not record your acceptance. Please try again.");
  }
}
