"use client";

import {
  ArrowLeftRight,
  LifeBuoy,
  Bell as BellIcon,
  ChartColumn,
  ChevronRight,
  ChevronsUpDown,
  Cookie,
  Ellipsis,
  LogOut,
  type LucideIcon,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  UserRound,
} from "lucide-react";
import dynamic from "next/dynamic";
import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useEffectEvent, useState, useSyncExternalStore } from "react";

import type { AdminProject } from "#/app/(platform)/layout";
import type { CurrentPersonnel } from "#/app/auth";
import { openCookieSettings } from "#/components/common/cookie-consent";
import { Icons } from "#/components/icons";
import {
  type AdminTabs,
  groupRoleTabs,
  type NavLinkItem,
  type RoleTab,
  phoneTabOrder,
  reportingLinks,
  roleLabels,
  roleTabs,
  tabHref,
} from "#/components/shell/nav-config";
import { NavigationProgress } from "#/components/shell/navigation-progress";
import type { WorkspaceHit } from "#/lib/actions/workspace-search";
import { Avatar, AvatarFallback, AvatarImage } from "#/components/ui/avatar";
import { Dialog, DialogContent, DialogTitle } from "#/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "#/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "#/components/ui/tooltip";
import { toastOnError } from "#/components/ui/use-toast";
import type { ImplementerPersonnel } from "#/lib/actions/fetch-personnel";
import type { SessionUser } from "#/lib/auth/session-user";
import { roleHome } from "#/lib/auth/role-home";
import { signOut } from "#/lib/auth-client";
import { SIDEBAR_COOKIE, type SidebarPreference, sidebarCookieValue } from "#/lib/sidebar-cookie";
import { cn, getInitials } from "#/lib/utils";

export type { AdminTabs };

// Loaded when opened: its form pulls in libphonenumber-js and the date picker, which no other part
// of the shell needs on every page.
const ProfileDialog = dynamic(
  () => import("#/components/common/profile/profile-dialog").then((mod) => mod.ProfileDialog),
  { ssr: false },
);
const MembershipSwitcher = dynamic(
  () => import("#/components/common/membership-switcher").then((mod) => mod.MembershipSwitcher),
  { ssr: false },
);
const ProjectSwitcher = dynamic(
  () => import("#/components/common/project-switcher").then((mod) => mod.ProjectSwitcher),
  { ssr: false },
);
type NotificationBellComponent =
  typeof import("#/components/common/notifications/notification-bell").NotificationBell;

/**
 * The bell's code, loaded once the page has hydrated. Not next/dynamic: the bell moves between the
 * sidebar and the phone header after hydration, and a Suspense boundary there would be held back by
 * React's reveal throttle, delaying the unread count by a quarter of a second on phones.
 */
function useNotificationBell() {
  const [Bell, setBell] = useState<NotificationBellComponent | null>(null);
  // effect: imports the bell's module after hydration and keeps it for the rest of the session
  useEffect(() => {
    let live = true;
    void import("#/components/common/notifications/notification-bell").then((mod) => {
      if (live) setBell(() => mod.NotificationBell);
    });
    return () => {
      live = false;
    };
  }, []);
  return Bell;
}
const RoleSwitcher = dynamic(
  () => import("#/components/common/role-switcher").then((mod) => mod.RoleSwitcher),
  { ssr: false },
);
const loadCommandMenu = () =>
  import("#/components/shell/command-menu").then((mod) => mod.CommandMenu);
const CommandMenu = dynamic(loadCommandMenu, { ssr: false });
const QuickRecordDrawer = dynamic(
  () => import("#/components/shell/quick-record-drawer").then((mod) => mod.QuickRecordDrawer),
  { ssr: false },
);
const HelpDialog = dynamic(
  () => import("#/components/shell/help-dialog").then((mod) => mod.HelpDialog),
  { ssr: false },
);

const desktopQuery = "(min-width: 48rem)";
// Below 68rem (1088px) the sidebar opens as a rail unless the user chose; app/globals.css `rail` matches.
const railQuery = "(width < 68rem)";

function useMediaQuery(query: string, serverValue: boolean) {
  return useSyncExternalStore(
    (onChange) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", onChange);
      return () => list.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
    () => serverValue,
  );
}

/** Whether the sidebar (rather than the phone bars) is showing. Before hydration, assume a desktop. */
const useIsDesktop = () => useMediaQuery(desktopQuery, true);

const isApple = () => /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

/** ⌘K on Apple devices, Ctrl K elsewhere (most of this app's users); Ctrl K before hydration. */
function useShortcutLabel() {
  return useSyncExternalStore(
    () => () => {},
    () => (isApple() ? "⌘K" : "Ctrl K"),
    () => "Ctrl K",
  );
}

function isTyping(target: EventTarget | null) {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
  );
}

/** A spinner in place of the icon while the link's page loads. */
function LinkIcon({ icon: Icon, className }: { icon: LucideIcon; className?: string }) {
  const { pending } = useLinkStatus();
  return (
    <span className={cn("relative grid shrink-0 place-items-center", className)} aria-hidden>
      <Icon className={cn("size-[1.125rem]", pending && "invisible")} />
      {pending && (
        <span className="absolute animate-fade-in-late">
          <span className="block size-3.5 animate-spin rounded-full border-2 border-current border-r-transparent opacity-70" />
        </span>
      )}
    </span>
  );
}

function CollapsedTooltip({
  collapsed,
  label,
  children,
}: {
  collapsed: boolean;
  label: string;
  children: React.ReactElement;
}) {
  if (!collapsed) return children;
  return (
    <Tooltip>
      <TooltipTrigger render={children} />
      <TooltipContent side="right" sideOffset={10}>
        {label}
      </TooltipContent>
    </Tooltip>
  );
}

export function LayoutClient({
  children,
  user,
  profile,
  isAdminUser,
  adminTabs,
  adminProjects,
  personnel,
  sidebarPreference,
  workplace,
}: {
  children: React.ReactNode;
  user: SessionUser | null;
  profile: CurrentPersonnel | null;
  isAdminUser: boolean;
  adminTabs: AdminTabs;
  adminProjects: AdminProject[] | null;
  personnel: ImplementerPersonnel | null;
  sidebarPreference: SidebarPreference;
  /** The user's hub, or a teacher's school: the shell keeps it in view. */
  workplace: string | null;
}) {
  const pathname = usePathname();
  const [firstSegment = "", secondSegment] = pathname.slice(1).split("/");

  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [quickRecord, setQuickRecord] = useState<WorkspaceHit | null>(null);
  const [loading, setLoading] = useState(false);
  // "auto" until the user picks: a rail below 68rem, the full sidebar above. CSS draws it from
  // data-sidebar, so the server's HTML is right at any width; the JS below only follows.
  const [sidebar, setSidebar] = useState(sidebarPreference);
  const isNarrow = useMediaQuery(railQuery, false);
  const collapsed = sidebar === "auto" ? isNarrow : sidebar === "collapsed";
  const [commandOpen, setCommandOpen] = useState(false);
  const [commandLoaded, setCommandLoaded] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  // The link the user just chose shows as the current one at once, before its page arrives.
  const [pending, setPending] = useState<{ href: string; from: string } | null>(null);
  const pendingHref = pending?.from === pathname ? pending.href : null;
  const isDesktop = useIsDesktop();
  const NotificationBell = useNotificationBell();
  // Until its code arrives the bell is drawn in place, so nothing beside it moves when it does.
  const bell = (className: string) =>
    user ? (
      NotificationBell ? (
        // oxlint-disable-next-line react/static-components -- a module export kept in state once imported, not created here
        <NotificationBell className={className} />
      ) : (
        <span
          aria-hidden
          className={cn("grid place-items-center text-shamiri-text-grey", className)}
        >
          <BellIcon className="size-[1.125rem]" />
        </span>
      )
    ) : null;

  const role = user?.activeMembership?.role;
  const homeHref = role ? roleHome[role] : "/";
  // Pages outside a role area (a notification's redirect, say) keep the navigation of the user's role.
  const inRoleArea = roleTabs(firstSegment, adminTabs).length > 0;
  const mainRoute = inRoleArea ? firstSegment : homeHref.slice(1);
  const subRoute = inRoleArea ? secondSegment : undefined;
  const tabs = roleTabs(mainRoute, adminTabs);
  const tabGroups = groupRoleTabs(tabs);
  const reports = reportingLinks(mainRoute);
  const reportingActive = pendingHref
    ? reports.some((report) => report.href === pendingHref)
    : subRoute === "reporting";

  const isActive = (tab: RoleTab) => {
    if (pendingHref) return pendingHref === tabHref(mainRoute, tab);
    const segment = subRoute ?? "";
    return segment === tab.segment || segment === tab.alsoActiveOn;
  };

  const displayName = user?.name || user?.email || "";
  const userInitials = user?.name ? getInitials(user.name) : displayName.charAt(0).toUpperCase();
  const avatarUrl = user?.image ?? null;
  const hasSwitchers = adminProjects !== null || personnel !== null || isAdminUser;
  const roleLabel = role ? roleLabels[role] : null;
  // Every platform role searches its own scoped records via ⌘K (lib/actions/workspace-search.ts).
  const searchesRecords =
    role === "HUB_COORDINATOR" ||
    role === "SUPERVISOR" ||
    role === "FELLOW" ||
    role === "CLINICAL_LEAD" ||
    role === "CLINICAL_TEAM" ||
    role === "TEACHER" ||
    role === "ADMIN";
  const commandPlaceholder =
    role === "FELLOW"
      ? "Search schools and pages…"
      : role === "CLINICAL_LEAD" || role === "CLINICAL_TEAM"
        ? "Search students and pages…"
        : role === "TEACHER"
          ? "Search referrals and pages…"
          : role === "ADMIN"
            ? "Search hubs, schools and pages…"
            : "Search schools, people and pages…";
  const shortcut = useShortcutLabel();

  const openCommandMenu = () => {
    setCommandLoaded(true);
    setCommandOpen(true);
  };

  const toggleSidebar = () => {
    const next = collapsed ? "expanded" : "collapsed";
    document.cookie = `${SIDEBAR_COOKIE}=${sidebarCookieValue[next]}; path=/; max-age=31536000; samesite=lax`;
    setSidebar(next);
  };

  const onSidebarShortcut = useEffectEvent(toggleSidebar);

  // effect: listens for the shell's keyboard shortcuts on the window, outside React
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setCommandLoaded(true);
        setCommandOpen((open) => !open);
        return;
      }
      if (
        event.key === "[" &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey &&
        !isTyping(event.target) &&
        window.matchMedia(desktopQuery).matches
      ) {
        onSidebarShortcut();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // effect: marks <html> while the phone tab bar exists, so widgets outside the shell keep clear of it
  useEffect(() => {
    const root = document.documentElement;
    root.toggleAttribute("data-tab-bar", true);
    return () => root.removeAttribute("data-tab-bar");
  }, []);

  const choose = (href: string) => setPending({ href, from: pathname });

  const avatar = (className?: string) => (
    <Avatar className={cn("size-8 shrink-0", className)} aria-hidden>
      {avatarUrl ? <AvatarImage src={avatarUrl} width={32} height={32} alt="" /> : null}
      <AvatarFallback>{userInitials}</AvatarFallback>
    </Avatar>
  );

  const renderSwitchers = (className: string) => (
    <div className={className}>
      {adminProjects && (
        <ProjectSwitcher
          loading={loading}
          setLoading={setLoading}
          user={user}
          projects={adminProjects}
        />
      )}
      {personnel && (
        <RoleSwitcher
          loading={loading}
          setLoading={setLoading}
          user={user}
          implementerMembers={personnel}
        />
      )}
      {isAdminUser && (
        <MembershipSwitcher
          loading={loading}
          setLoading={setLoading}
          user={user}
          isAdminUser={isAdminUser}
        />
      )}
    </div>
  );

  // The phone menu and the sidebar's account menu show the same items; only one is visible.
  const accountMenuItems = (
    <>
      <DropdownMenuItem className="gap-2.5" onClick={() => setIsProfileOpen(true)}>
        <UserRound className="size-4 text-shamiri-text-grey" />
        My Profile
      </DropdownMenuItem>
      <DropdownMenuItem className="gap-2.5" onClick={openCookieSettings}>
        <Cookie className="size-4 text-shamiri-text-grey" />
        Cookie settings
      </DropdownMenuItem>
      <DropdownMenuItem className="gap-2.5" onClick={() => setIsHelpOpen(true)}>
        <LifeBuoy className="size-4 text-shamiri-text-grey" />
        Get help
      </DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem className="gap-2.5" onClick={toastOnError(signOut)}>
        <LogOut className="size-4 text-shamiri-text-grey" />
        Sign out
      </DropdownMenuItem>
    </>
  );

  const accountSummary = (
    <DropdownMenuLabel className="flex items-center gap-3 px-2 py-2 font-normal">
      {avatar("size-9")}
      <span className="min-w-0">
        <span className="block truncate text-sm font-medium text-shamiri-black">{displayName}</span>
        {user?.email && user.email !== displayName && (
          <span className="block truncate text-xs text-muted-foreground">{user.email}</span>
        )}
        {(roleLabel || workplace) && (
          <span className="block truncate text-xs text-muted-foreground">
            {[roleLabel, workplace].filter(Boolean).join(" · ")}
          </span>
        )}
      </span>
    </DropdownMenuLabel>
  );

  // Phone tab bar: the first destinations, then "More" for the rest when they don't all fit.
  const phoneTabs = phoneTabOrder(mainRoute, tabs);
  const barTabs = tabs.length <= 5 && reports.length === 0 ? phoneTabs : phoneTabs.slice(0, 4);
  const moreTabs = phoneTabs.slice(barTabs.length);
  const hasMore = moreTabs.length > 0 || reports.length > 0;
  const moreActive = moreTabs.some(isActive) || reportingActive;
  const commandPages: NavLinkItem[] = tabs.map((tab) => ({
    href: tabHref(mainRoute, tab),
    label: tab.label,
    icon: tab.icon,
  }));

  return (
    <div
      data-sidebar={sidebar}
      className="group/shell min-h-dvh bg-shell md:grid md:grid-cols-[15.5rem_minmax(0,1fr)] md:rail:grid-cols-[4.25rem_minmax(0,1fr)]"
    >
      <Suspense>
        <NavigationProgress />
      </Suspense>
      <a
        href="#main-content"
        className="sr-only z-100 rounded-md bg-white px-3 py-2 text-sm font-medium shadow-lg focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>

      {/* Desktop sidebar */}
      <aside
        aria-label="Sidebar"
        className="sticky top-0 hidden h-dvh flex-col gap-3 overflow-y-auto overflow-x-hidden overscroll-contain px-3 py-3 no-scrollbar print:hidden md:flex rail:px-2.5"
      >
        <div className="flex h-9 items-center gap-1 rail:flex-col rail:h-auto rail:gap-2">
          <Link
            href={homeHref}
            className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg px-1.5 py-1 outline-none focus-visible:ring-2 focus-visible:ring-shamiri-new-blue"
          >
            <Icons.logoMark className="size-7 shrink-0" />
            <span className="min-w-0 rail:sr-only">
              <span className="block truncate font-heading text-[0.9375rem] leading-5 font-semibold tracking-tight text-shamiri-black">
                Shamiri Hub
              </span>
              {workplace && (
                <span className="block truncate text-xs leading-4 text-shamiri-text-grey">
                  {workplace}
                </span>
              )}
            </span>
          </Link>
          <CollapsedTooltip collapsed={collapsed} label="Expand sidebar  [">
            <button
              type="button"
              onClick={toggleSidebar}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              aria-keyshortcuts="["
              className="relative touch-target grid size-8 shrink-0 place-items-center rounded-md text-shamiri-text-grey transition-colors hover:bg-black/5 hover:text-shamiri-black focus-visible:ring-2 focus-visible:ring-shamiri-new-blue focus-visible:outline-none"
            >
              {collapsed ? (
                <PanelLeftOpen className="size-[1.125rem]" />
              ) : (
                <PanelLeftClose className="size-[1.125rem]" />
              )}
            </button>
          </CollapsedTooltip>
        </div>

        <CollapsedTooltip collapsed={collapsed} label={`Search  ${shortcut}`}>
          <button
            type="button"
            onClick={openCommandMenu}
            onPointerEnter={() => void loadCommandMenu()}
            aria-label={searchesRecords ? "Search records and pages" : "Search pages and commands"}
            aria-keyshortcuts="Control+K Meta+K"
            className="flex h-9 w-full shrink-0 items-center gap-2 rounded-lg bg-white px-2.5 text-sm text-shamiri-placeholder shadow-panel transition-shadow hover:shadow-md focus-visible:ring-2 focus-visible:ring-shamiri-new-blue focus-visible:outline-none rail:justify-center rail:bg-transparent rail:px-0 rail:shadow-none rail:hover:bg-black/[0.045]"
          >
            <Search className="size-4 shrink-0 text-shamiri-text-grey" />
            <span className="flex-1 text-left rail:hidden">Search…</span>
            <kbd className="rail:hidden">{shortcut}</kbd>
          </button>
        </CollapsedTooltip>

        <nav aria-label="Main" className="flex flex-col gap-3">
          {tabGroups.map((group, groupIndex) => (
            <div key={group.label} className="flex flex-col gap-0.5">
              {groupIndex > 0 && (
                <div aria-hidden className="mx-1.5 mb-1.5 hidden h-px bg-black/[0.06] rail:block" />
              )}
              <p className="px-2.5 pt-1 pb-1 text-[0.6875rem] font-medium tracking-caps text-shamiri-text-grey uppercase rail:sr-only">
                {group.label}
              </p>
              {group.tabs.map((tab) => {
                const href = tabHref(mainRoute, tab);
                const active = isActive(tab);
                return (
                  <CollapsedTooltip key={tab.segment} collapsed={collapsed} label={tab.label}>
                    <Link
                      href={href}
                      onClick={() => choose(href)}
                      aria-current={active ? "page" : undefined}
                      className="sidebar-item"
                    >
                      <LinkIcon icon={tab.icon} className="sidebar-icon" />
                      <span className="truncate rail:sr-only">{tab.label}</span>
                    </Link>
                  </CollapsedTooltip>
                );
              })}
              {groupIndex === tabGroups.length - 1 && reports.length > 0 && (
                <DropdownMenu>
                  <CollapsedTooltip collapsed={collapsed} label="Reporting">
                    <DropdownMenuTrigger
                      data-active={reportingActive}
                      className="sidebar-item cursor-pointer data-popup-open:bg-black/[0.045]"
                    >
                      <ChartColumn aria-hidden className="sidebar-icon size-[1.125rem] shrink-0" />
                      <span className="flex-1 truncate text-left rail:sr-only">Reporting</span>
                      <ChevronRight
                        aria-hidden
                        className="size-4 text-shamiri-text-grey rail:hidden"
                      />
                    </DropdownMenuTrigger>
                  </CollapsedTooltip>
                  <DropdownMenuContent side="right" align="start" sideOffset={10} className="w-60">
                    {reports.map((report) => (
                      <DropdownMenuItem
                        key={report.href}
                        className="gap-2.5"
                        onClick={() => choose(report.href)}
                        render={<Link href={report.href} />}
                      >
                        <report.icon className="size-4 text-shamiri-text-grey" />
                        {report.label}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </div>
          ))}
        </nav>

        <div className="mt-auto flex flex-col gap-2">
          {hasSwitchers && !collapsed && isDesktop && renderSwitchers("flex flex-col gap-1.5")}
          {hasSwitchers && collapsed && (
            // The switchers need the width of the full sidebar; from the rail, this opens it.
            <CollapsedTooltip collapsed label="Switch project or role">
              <button
                type="button"
                onClick={toggleSidebar}
                aria-label="Switch project or role"
                className="sidebar-item cursor-pointer"
              >
                <ArrowLeftRight aria-hidden className="sidebar-icon size-[1.125rem] shrink-0" />
              </button>
            </CollapsedTooltip>
          )}
          <div className="flex items-center gap-1 border-t border-black/[0.06] pt-2 rail:flex-col-reverse">
            <DropdownMenu>
              <DropdownMenuTrigger
                aria-label={displayName}
                className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 rounded-lg p-1.5 text-left outline-none transition-colors hover:bg-black/[0.045] focus-visible:ring-2 focus-visible:ring-shamiri-new-blue data-popup-open:bg-black/[0.045] rail:flex-none"
              >
                {avatar()}
                <span className="min-w-0 flex-1 rail:hidden">
                  <span className="block truncate text-sm font-medium text-shamiri-black">
                    {displayName}
                  </span>
                  {roleLabel && (
                    <span className="block truncate text-xs text-muted-foreground">
                      {roleLabel}
                    </span>
                  )}
                </span>
                <ChevronsUpDown
                  aria-hidden
                  className="size-4 shrink-0 text-shamiri-text-grey rail:hidden"
                />
              </DropdownMenuTrigger>
              <DropdownMenuContent side="top" align="start" sideOffset={8} className="w-64">
                {accountSummary}
                <DropdownMenuSeparator />
                {accountMenuItems}
              </DropdownMenuContent>
            </DropdownMenu>
            {isDesktop && bell("size-9 shrink-0")}
          </div>
        </div>
      </aside>

      <div className="flex min-h-dvh min-w-0 flex-col md:py-2 md:pr-2">
        {/* Phone top bar */}
        <header className="shrink-0 border-b bg-white pt-[env(safe-area-inset-top)] print:hidden md:hidden">
          <div className="flex h-14 items-center gap-1 px-3">
            <Link
              href={homeHref}
              prefetch={false}
              className="flex min-h-11 min-w-0 items-center gap-2 rounded-lg px-1 py-1 outline-none focus-visible:ring-2 focus-visible:ring-shamiri-new-blue"
            >
              <Icons.logoMark className="size-7 shrink-0" />
              <span className="min-w-0">
                <span className="block truncate font-heading text-[1.0625rem] leading-5 font-semibold tracking-tight text-shamiri-black">
                  Shamiri Hub
                </span>
                {workplace && (
                  <span className="block truncate text-xs leading-4 text-shamiri-text-grey">
                    {workplace}
                  </span>
                )}
              </span>
            </Link>
            <div className="ml-auto flex items-center gap-1">
              <button
                type="button"
                onClick={openCommandMenu}
                aria-label={
                  searchesRecords ? "Search records and pages" : "Search pages and commands"
                }
                className="relative touch-target grid size-10 place-items-center rounded-full text-shamiri-text-dark-grey transition-colors active:bg-black/5"
              >
                <Search className="size-5" />
              </button>
              {!isDesktop && bell("relative touch-target size-10")}
              <DropdownMenu>
                <DropdownMenuTrigger
                  aria-label="Account menu"
                  className="relative touch-target grid size-10 place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-shamiri-new-blue"
                >
                  {avatar()}
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-[calc(100vw-1.5rem)] max-w-sm">
                  {accountSummary}
                  <DropdownMenuSeparator />
                  {hasSwitchers && (
                    <>
                      {renderSwitchers("flex flex-col gap-2 p-2")}
                      <DropdownMenuSeparator />
                    </>
                  )}
                  {accountMenuItems}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </header>

        {/* overflow-clip (not -hidden): hidden makes <main> a scroll container, which breaks
            position:sticky for every descendant; clip clips without capturing sticky.
            flex-col + *:min-w-0 lets every page fill the viewport height so PageFooter stays
            anchored at the bottom while wide tables scroll inside themselves. */}
        <main
          id="main-content"
          className="flex min-h-0 grow flex-col overflow-clip bg-white *:min-w-0 *:grow pb-[calc(4.5rem+env(safe-area-inset-bottom))] md:rounded-xl md:pb-0 md:shadow-panel"
        >
          {children}
        </main>
      </div>

      {/* Phone tab bar */}
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-40 border-t bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-1px_12px_0] shadow-black/5 print:hidden md:hidden"
      >
        <ul className="mx-auto grid h-16 max-w-xl auto-cols-fr grid-flow-col px-1">
          {barTabs.map((tab) => {
            const href = tabHref(mainRoute, tab);
            const active = isActive(tab);
            return (
              <li key={tab.segment} className="flex">
                <Link
                  href={href}
                  prefetch={false}
                  onClick={() => choose(href)}
                  aria-current={active ? "page" : undefined}
                  className="tab-bar-item"
                >
                  <span className="tab-bar-pill">
                    <LinkIcon icon={tab.icon} />
                  </span>
                  <span className="max-w-full truncate px-0.5">{tab.label}</span>
                </Link>
              </li>
            );
          })}
          {hasMore && (
            <li className="flex">
              <button
                type="button"
                onClick={() => setMoreOpen(true)}
                aria-haspopup="dialog"
                data-active={moreActive}
                className="tab-bar-item"
              >
                <span className="tab-bar-pill">
                  <Ellipsis aria-hidden className="size-5" />
                </span>
                More
              </button>
            </li>
          )}
        </ul>
      </nav>

      {hasMore && (
        <Dialog open={moreOpen} onOpenChange={setMoreOpen}>
          <DialogContent className="gap-3 px-3 pb-[calc(1rem+env(safe-area-inset-bottom))]">
            <DialogTitle className="px-2 pt-1">More</DialogTitle>
            <MoreLinks
              items={moreTabs.map((tab) => ({
                href: tabHref(mainRoute, tab),
                label: tab.label,
                icon: tab.icon,
              }))}
              isCurrent={(href) =>
                moreTabs.some((tab) => tabHref(mainRoute, tab) === href && isActive(tab))
              }
              onChoose={(href) => {
                choose(href);
                setMoreOpen(false);
              }}
            />
            {reports.length > 0 && (
              <>
                <p className="px-2 pt-2 text-xs font-medium tracking-caps text-shamiri-text-grey uppercase">
                  Reporting
                </p>
                <MoreLinks
                  items={reports}
                  isCurrent={(href) => pathname.startsWith(href)}
                  onChoose={(href) => {
                    choose(href);
                    setMoreOpen(false);
                  }}
                />
              </>
            )}
          </DialogContent>
        </Dialog>
      )}

      {commandLoaded && (
        <CommandMenu
          open={commandOpen}
          onOpenChange={setCommandOpen}
          pages={commandPages}
          reports={reports}
          onOpenProfile={() => setIsProfileOpen(true)}
          onOpenHelp={() => setIsHelpOpen(true)}
          onSelectRecord={(record) => setQuickRecord(record)}
          currentHref={tabs.filter(isActive).map((tab) => tabHref(mainRoute, tab))[0] ?? null}
          searchesRecords={searchesRecords}
          searchPlaceholder={commandPlaceholder}
        />
      )}
      {quickRecord && (
        <QuickRecordDrawer
          record={quickRecord}
          onOpenChange={(open) => {
            if (!open) setQuickRecord(null);
          }}
        />
      )}
      {isHelpOpen && (
        <HelpDialog open={isHelpOpen} onOpenChange={setIsHelpOpen} shortcut={shortcut} />
      )}
      {isProfileOpen && (
        <ProfileDialog isOpen={isProfileOpen} onOpenChange={setIsProfileOpen} profile={profile} />
      )}
    </div>
  );
}

function MoreLinks({
  items,
  isCurrent,
  onChoose,
}: {
  items: NavLinkItem[];
  isCurrent: (href: string) => boolean;
  onChoose: (href: string) => void;
}) {
  if (items.length === 0) return null;
  return (
    <ul className="grid grid-cols-1 gap-1">
      {items.map((item) => (
        <li key={item.href}>
          <Link
            href={item.href}
            onClick={() => onChoose(item.href)}
            aria-current={isCurrent(item.href) ? "page" : undefined}
            className="flex h-12 items-center gap-3 rounded-xl px-3 text-[0.9375rem] font-medium text-shamiri-black transition-colors active:bg-black/5 aria-[current=page]:bg-shamiri-new-light-blue aria-[current=page]:text-shamiri-new-blue"
          >
            <span className="grid size-8 place-items-center rounded-lg bg-background-secondary text-shamiri-text-dark-grey">
              <item.icon aria-hidden className="size-[1.125rem]" />
            </span>
            {item.label}
            <ChevronRight aria-hidden className="ml-auto size-4 text-shamiri-text-grey" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
