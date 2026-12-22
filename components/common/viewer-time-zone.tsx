"use client";

import { getLocalTimeZone } from "@internationalized/date";
import { useRouter } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";

import { TIME_ZONE_COOKIE } from "#/lib/schedule-view";

const subscribe = () => () => {};

/**
 * Stores the browser's time zone in the cookie the server reads with `viewerTimeZone()`, and
 * re-renders the page once it changes. Returns `"UTC"` during SSR/hydration when the cookie is not
 * yet present, then the browser's local time zone.
 */
export function useViewerTimeZoneCookie(serverTimeZone: string | null) {
  const router = useRouter();
  const browserTimeZone = useSyncExternalStore(subscribe, getLocalTimeZone, () => "UTC");
  // effect: the server reads the browser's time zone from this cookie to work out dates and times
  useEffect(() => {
    const localTimeZone = getLocalTimeZone();
    if (localTimeZone === serverTimeZone) return;
    // oxlint-disable-next-line unicorn/no-document-cookie -- one cookie, no Cookie Store API in all browsers yet
    document.cookie = `${TIME_ZONE_COOKIE}=${encodeURIComponent(localTimeZone)}; path=/; max-age=31536000; samesite=lax`;
    router.refresh();
  }, [serverTimeZone, router]);
  return browserTimeZone;
}

export function ViewerTimeZoneCookie({ serverTimeZone }: { serverTimeZone: string | null }) {
  useViewerTimeZoneCookie(serverTimeZone);
  return null;
}
