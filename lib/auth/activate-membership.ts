import { and, eq } from "drizzle-orm";

import { db } from "#/db/client";
import { implementerMember } from "#/db/schema";

/**
 * Makes one of the user's memberships the active one: the session treats the most recently
 * updated membership as active. Returns false when the membership isn't the user's.
 */
export async function activateMembership(userId: string, membershipId: number) {
  const updated = await db
    .update(implementerMember)
    .set({ updatedAt: new Date() })
    .where(and(eq(implementerMember.id, membershipId), eq(implementerMember.userId, userId)))
    .returning({ id: implementerMember.id });
  return updated.length > 0;
}
