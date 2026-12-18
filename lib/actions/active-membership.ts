"use server";

import { getCachedSession } from "#/lib/auth";
import { activateMembership } from "#/lib/auth/activate-membership";

// no-refresh: the client reloads the whole app next
export async function setActiveMembership(membershipId: number): Promise<void> {
  const userId = (await getCachedSession())?.user.id;
  if (!userId) {
    throw new Error("The session has not been authenticated");
  }
  if (!(await activateMembership(userId, membershipId))) {
    throw new Error("Membership not found");
  }
}
