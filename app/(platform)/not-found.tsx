import { Compass } from "lucide-react";
import Link from "next/link";
import { getCurrentUserSession } from "#/app/auth";
import { buttonVariants } from "#/components/ui/button-variants";
import { roleHome } from "#/lib/auth/role-home";

export default async function PlatformNotFound() {
  const session = await getCurrentUserSession();
  const viewerRole = session?.user.activeMembership?.role;

  return (
    <div className="flex w-full items-center justify-center px-6 py-20">
      <div className="flex max-w-sm flex-col items-center gap-5 text-center">
        <span
          aria-hidden
          className="grid size-14 place-items-center rounded-2xl bg-white text-shamiri-new-blue shadow-panel"
        >
          <Compass className="size-7" />
        </span>
        <div className="space-y-2">
          <h1 className="text-2xl font-semibold text-shamiri-black">Page not found</h1>
          <p className="text-sm text-muted-foreground">
            This page could not be found. Check the address, or go back to your home page.
          </p>
        </div>
        <Link href={viewerRole ? roleHome[viewerRole] : "/"} className={buttonVariants()}>
          Go to home page
        </Link>
      </div>
    </div>
  );
}
