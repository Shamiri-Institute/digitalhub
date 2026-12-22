"use client";

import * as Sentry from "@sentry/nextjs";
import { TriangleAlert, WifiOff } from "lucide-react";
import { type ReactNode, useEffect, useSyncExternalStore } from "react";
import { StatusState, SupportEmail } from "#/components/common/status-state";
import { Button } from "#/components/ui/button";

function subscribeOnline(onChange: () => void) {
  window.addEventListener("online", onChange);
  window.addEventListener("offline", onChange);
  return () => {
    window.removeEventListener("online", onChange);
    window.removeEventListener("offline", onChange);
  };
}

/** A page that failed to render: says whether the network is the cause and offers a retry. */
export function ErrorState({
  error,
  retry,
  extraActions,
  className,
}: {
  error: unknown;
  retry: () => void;
  extraActions?: ReactNode;
  className?: string;
}) {
  // effect: reports the caught render error to Sentry (no-op without DSN) and the console off-prod
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_ENV !== "production") {
      console.error(error);
    }
    Sentry.captureException(error);
  }, [error]);

  const online = useSyncExternalStore(
    subscribeOnline,
    () => navigator.onLine,
    () => true,
  );

  const actions = (
    <>
      <Button onClick={retry}>Try again</Button>
      {extraActions}
    </>
  );

  if (!online) {
    return (
      <StatusState
        icon={WifiOff}
        tone="warning"
        title="You're offline"
        actions={actions}
        className={className}
      >
        This page could not load because the device has no connection. Reconnect, then try again.
      </StatusState>
    );
  }
  return (
    <StatusState
      icon={TriangleAlert}
      tone="warning"
      title="Something went wrong"
      actions={actions}
      className={className}
    >
      This page could not load. Try again. If the problem continues, email <SupportEmail />.
    </StatusState>
  );
}
