import { redirect } from "next/navigation";

import { getCurrentUserSession } from "#/app/auth";
import { roleHome } from "#/lib/auth/role-home";

// Email links name no role, since a reader may hold several: open the ticket in the one they are
// signed in as. The ticket page marks its notifications read.
// shortcut: tickets record no role, so a reader with several memberships may land in the wrong one;
// store the recipient's membership on the notification and switch to it here if that bites.
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ ticketId: string }> },
) {
  const { ticketId } = await params;
  const path = `/tickets/${encodeURIComponent(ticketId)}`;
  const membership = (await getCurrentUserSession())?.user.activeMembership;
  // The proxy only checks that a cookie exists, so an expired session still lands here.
  if (!membership) redirect(`/login?next=${encodeURIComponent(path)}`);
  redirect(`${roleHome[membership.role]}${path}`);
}
