"use client";

import * as Sentry from "@sentry/nextjs";
import { TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";
import { Button } from "#/components/ui/button";

export default function PlatformError({ error, retry }: { error: unknown; retry: () => void }) {
  // effect: reports the caught render error to Sentry (no-op without DSN) and the console off-prod
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_ENV !== "production") {
      console.error(error);
    }
    Sentry.captureException(error);
  }, [error]);

  return (
    <div className="flex w-full items-center justify-center px-6 py-20">
      <div className="flex max-w-sm flex-col items-center gap-5 text-center">
        <span
          aria-hidden
          className="grid size-14 place-items-center rounded-2xl bg-white text-shamiri-dark-orange shadow-panel"
        >
          <TriangleAlert className="size-7" />
        </span>
        <div className="space-y-2">
          <h1 className="text-2xl font-semibold text-shamiri-black">Something went wrong</h1>
          <p className="text-sm text-muted-foreground">
            This page could not load. Try again. If the problem continues, email{" "}
            <Link
              href="mailto:tech-support@shamiri.institute"
              className="font-medium text-shamiri-new-blue hover:underline"
            >
              tech-support@shamiri.institute
            </Link>
            .
          </p>
        </div>
        <Button onClick={retry}>Try again</Button>
      </div>
    </div>
  );
}
