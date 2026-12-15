"use client";

import * as Sentry from "@sentry/nextjs";
import Link from "next/link";
import * as React from "react";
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
  // effect: reports the caught render error to Sentry (no-op without DSN) and the console off-prod
  React.useEffect(() => {
    if (process.env.NEXT_PUBLIC_ENV !== "production") {
      console.error(error);
    }
    Sentry.captureException(error);
  }, [error]);

  const handleRedirectToLogin = async () => {
    // Asked before anything is cleared, so a user who stays keeps their saved data.
    const leave = confirmLeave();
    if (!leave) return;
    localStorage.clear();
    sessionStorage.clear();
    reset();
    await signOutAndLeave(leave);
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background-secondary px-6">
      <div className="relative z-10 w-full max-w-md overflow-hidden rounded-2xl border border-border bg-white shadow-lg">
        <div className="flex flex-col items-center justify-center space-y-3 border-b border-grey-border bg-white px-4 py-6 pt-8 text-center sm:px-16">
          <Icons.logo className="h-9 text-shamiri-new-blue lg:h-10" />
          <h2 className="text-xl font-semibold text-shamiri-black">Oops! Something went wrong!</h2>
          <p className="text-sm text-muted-foreground">
            We couldn&apos;t complete your request. Please try refreshing the page or clearing your
            browser cache.
            <br />
            Need assistance? Our support team is ready to help!{" "}
            <Link
              href="mailto:tech-support@shamiri.institute"
              className="text-shamiri-new-blue hover:underline"
            >
              tech-support@shamiri.institute
            </Link>
          </p>
        </div>
        <div className="flex flex-col space-y-3 bg-background-secondary px-4 py-8 sm:px-16">
          <Button onClick={retry}>Try again</Button>
          <Button onClick={toastOnError(handleRedirectToLogin)} variant="outline">
            Sign out and clear saved data
          </Button>
        </div>
      </div>
    </div>
  );
}
