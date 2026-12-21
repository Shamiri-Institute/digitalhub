"use client";

import { ErrorState } from "#/components/common/error-state";
import { Icons } from "#/components/icons";
import { Button } from "#/components/ui/button";
import { toastOnError } from "#/components/ui/use-toast";
import { signOutAndLeave } from "#/lib/auth-client";
import { confirmLeave } from "#/lib/hooks/use-leave-guard";

export default function AppError({
  error,
  reset,
  retry,
}: {
  error: Error & { digest?: string };
  reset: () => void;
  retry: () => void;
}) {
  const handleSignOut = async () => {
    // Asked before anything is cleared, so a user who stays keeps their saved data.
    const leave = confirmLeave();
    if (!leave) return;
    localStorage.clear();
    sessionStorage.clear();
    reset();
    await signOutAndLeave(leave);
  };

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-background-secondary">
      <Icons.logo className="h-9 text-shamiri-new-blue" />
      <ErrorState
        error={error}
        retry={retry}
        className="py-12"
        extraActions={
          // Last resort for a page that keeps failing on bad saved data in this browser.
          <Button variant="outline" onClick={toastOnError(handleSignOut)}>
            Sign out and clear saved data
          </Button>
        }
      />
    </div>
  );
}
