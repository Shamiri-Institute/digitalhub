import { BellOff } from "lucide-react";
import Link from "next/link";
import { getCurrentUserSession } from "#/app/auth";
import { StatusState } from "#/components/common/status-state";
import { buttonVariants } from "#/components/ui/button-variants";
import { roleHome } from "#/lib/auth/role-home";

export default async function NotificationUnavailableState() {
  const session = await getCurrentUserSession();
  const viewerRole = session?.user.activeMembership?.role;

  return (
    <StatusState
      icon={BellOff}
      title="No longer available"
      actions={
        <Link href={viewerRole ? roleHome[viewerRole] : "/"} className={buttonVariants()}>
          Go to home page
        </Link>
      }
    >
      <title>Notification unavailable | Shamiri Digital Hub</title>
      What this notification was about has been removed, or none of your roles can open it now.
    </StatusState>
  );
}
