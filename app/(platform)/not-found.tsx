import { Compass } from "lucide-react";
import Link from "next/link";
import { getCurrentUserSession } from "#/app/auth";
import { StatusState } from "#/components/common/status-state";
import { buttonVariants } from "#/components/ui/button-variants";
import { roleHome } from "#/lib/auth/role-home";

export default async function PlatformNotFound() {
  const session = await getCurrentUserSession();
  const viewerRole = session?.user.activeMembership?.role;

  return (
    <StatusState
      icon={Compass}
      title="Page not found"
      actions={
        <Link href={viewerRole ? roleHome[viewerRole] : "/"} className={buttonVariants()}>
          Go to home page
        </Link>
      }
    >
      <title>Page not found | Shamiri Digital Hub</title>
      This page could not be found. It may have moved, or your current role can&apos;t open it.
    </StatusState>
  );
}
