/** Remembers the sidebar the user chose, so the server renders it as chosen and the page never jumps. */
export const SIDEBAR_COOKIE = "sidebar_collapsed";

/** "auto" (no choice yet): the full sidebar on wide windows, an icon rail on narrower ones. */
export type SidebarPreference = "auto" | "collapsed" | "expanded";

export const sidebarCookieValue = { collapsed: "1", expanded: "0" } as const;

export function sidebarPreference(cookie: string | undefined): SidebarPreference {
  if (cookie === sidebarCookieValue.collapsed) return "collapsed";
  if (cookie === sidebarCookieValue.expanded) return "expanded";
  return "auto";
}
