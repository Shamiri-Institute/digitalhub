import { createAuthClient } from "better-auth/react";

import { confirmLeave } from "#/lib/hooks/use-leave-guard";

export const authClient = createAuthClient();

export async function signOut() {
  const leave = confirmLeave();
  if (leave) {
    await signOutAndLeave(leave);
  }
}

/** Signs out once `confirmLeave` has agreed. A failed sign-out throws and keeps the page guarded. */
export async function signOutAndLeave(leave: () => void) {
  await authClient.signOut({ fetchOptions: { throw: true } });
  leave();
  window.location.replace("/login");
}
