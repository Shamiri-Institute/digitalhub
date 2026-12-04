import { useEffect, useRef } from "react";

const LEAVE_MESSAGE = "You have unsaved changes. Leave without saving?";

/**
 * The parts of the browser's Navigation API used here. TypeScript's DOM types don't include it
 * yet, and not every browser has it, so it is optional.
 */
type NavigateEvent = Event & { navigationType: string; cancelable: boolean };
type NavigationApi = Pick<EventTarget, "addEventListener" | "removeEventListener">;

type Guard = { ask: () => boolean; leave: () => void };

const activeGuards = new Set<Guard>();

/**
 * Asks before an action that leaves the page's work behind without following a link, such as
 * switching project or signing out. Null when the user would rather stay. Otherwise a function to
 * call just before the page unloads, so it unloads without asking again; an action that fails, or
 * keeps the page, leaves every guard armed by not calling it.
 */
export function confirmLeave(): (() => void) | null {
  const guards = [...activeGuards];
  if (!guards.every((guard) => guard.ask())) {
    return null;
  }
  return () => {
    for (const guard of guards) {
      guard.leave();
    }
  };
}

/**
 * Asks before leaving while there are unsaved changes: on reload or closing the tab, on a click of
 * any link in the app (the sidebar's included), on the browser's Back and Forward, and wherever
 * `confirmLeave` is called. Returns a function to call just before leaving on purpose, such as a
 * reload the page offers.
 */
export function useLeaveGuard(unsaved: boolean, message = LEAVE_MESSAGE) {
  const leaving = useRef(false);

  // effect: listens to the window, document and navigation, outside React, while there are unsaved changes
  useEffect(() => {
    if (!unsaved) {
      return;
    }
    const askToLeave = () => leaving.current || window.confirm(message);

    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!leaving.current) {
        event.preventDefault();
      }
    };
    // Capture phase, so it runs before the router handles the click of a Link.
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      // A control that navigates with the router instead of a link names its target in
      // data-leave-href, as TabToggleNavigation's tabs do.
      const target =
        event.target instanceof Element ? event.target.closest("a[href], [data-leave-href]") : null;
      if (!target) return;
      let href: string;
      if (target instanceof HTMLAnchorElement) {
        if (target.target === "_blank" || target.download) return;
        href = target.href;
      } else {
        href = target.getAttribute("data-leave-href") ?? "";
      }
      const url = new URL(href, window.location.href);
      const here = window.location;
      if (url.origin !== here.origin) return;
      if (url.pathname === here.pathname && url.search === here.search) return;
      if (!askToLeave()) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    // Back and Forward within the app don't unload the page; the router handles them.
    const onNavigate = (event: Event) => {
      const navigate = event as NavigateEvent;
      if (navigate.navigationType === "traverse" && navigate.cancelable && !askToLeave()) {
        event.preventDefault();
      }
    };
    const navigation = (window as Window & { navigation?: NavigationApi }).navigation;

    const guard: Guard = {
      ask: askToLeave,
      leave: () => {
        leaving.current = true;
      },
    };
    activeGuards.add(guard);
    window.addEventListener("beforeunload", onBeforeUnload);
    document.addEventListener("click", onClick, true);
    navigation?.addEventListener("navigate", onNavigate);
    return () => {
      activeGuards.delete(guard);
      window.removeEventListener("beforeunload", onBeforeUnload);
      document.removeEventListener("click", onClick, true);
      navigation?.removeEventListener("navigate", onNavigate);
    };
  }, [unsaved, message]);

  return () => {
    leaving.current = true;
  };
}
