"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

/** Whether a click on a link leaves this page for another page of the app. */
function leavesPage(event: MouseEvent) {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
    return false;
  }
  const anchor = event.target instanceof Element ? event.target.closest("a[href]") : null;
  if (!(anchor instanceof HTMLAnchorElement)) return false;
  if ((anchor.target && anchor.target !== "_self") || anchor.hasAttribute("download")) return false;
  const url = new URL(anchor.href, window.location.href);
  const here = window.location;
  return (
    url.origin === here.origin && (url.pathname !== here.pathname || url.search !== here.search)
  );
}

/**
 * A thin bar along the top of the window from the click of a link until the next page shows, so a
 * slow network never looks like a tap that did nothing. It listens in the bubble phase, after
 * `useLeaveGuard` may have stopped a click the user chose not to follow, and shows nothing for a
 * navigation quicker than its delay.
 */
export function NavigationProgress() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const query = searchParams.toString();
  const here = query ? `${pathname}?${query}` : pathname;
  // The bar belongs to the page it started on; once the address changes it is gone.
  const [started, setStarted] = useState<{ at: number; from: string } | null>(null);
  const active = started?.from === here ? started : null;

  // effect: listens to clicks on the document, outside React
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (leavesPage(event)) {
        setStarted({ at: Date.now(), from: window.location.pathname + window.location.search });
      }
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  // effect: a timer that clears the bar after a navigation that never comes
  useEffect(() => {
    if (!active) return;
    const timeout = window.setTimeout(() => setStarted(null), 15_000);
    return () => window.clearTimeout(timeout);
  }, [active]);

  if (!active) return null;
  return (
    <div
      key={active.at}
      aria-hidden
      className="pointer-events-none fixed inset-x-0 top-0 z-100 h-0.5 animate-fade-in-late overflow-hidden"
    >
      <div className="h-full origin-left animate-nav-progress bg-shamiri-new-blue shadow-[0_0_8px_0] shadow-shamiri-new-blue/60" />
    </div>
  );
}
