"use client";

import {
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
import { Suspense, useEffect, useState, useSyncExternalStore } from "react";

import type { AdminProject } from "#/app/(platform)/layout";
import type { CurrentPersonnel } from "#/app/auth";
import { openCookieSettings } from "#/components/common/cookie-consent";
import { Icons } from "#/components/icons";
import {
  type AdminTabs,
  type NavLinkItem,
  type RoleTab,
  reportingLinks,
  roleLabels,
  roleTabs,
  tabHref,
} from "#/components/shell/nav-config";
import { NavigationProgress } from "#/components/shell/navigation-progress";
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
import { SIDEBAR_COOKIE } from "#/lib/sidebar-cookie";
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

const desktopQuery = "(min-width: 64rem)";

/** Whether the sidebar (rather than the phone bars) is showing. Before hydration, assume a desktop. */
function useIsDesktop() {
  return useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia(desktopQuery);
      query.addEventListener("change", onChange);
      return () => query.removeEventListener("change", onChange);
    },
    () => window.matchMedia(desktopQuery).matches,
    () => true,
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
  sidebarCollapsed,
}: {
  children: React.ReactNode;
  user: SessionUser | null;
  profile: CurrentPersonnel | null;
  isAdminUser: boolean;
  adminTabs: AdminTabs;
  adminProjects: AdminProject[] | null;
  personnel: ImplementerPersonnel | null;
  sidebarCollapsed: boolean;
}) {
  const pathname = usePathname();
  const [firstSegment = "", secondSegment] = pathname.slice(1).split("/");

  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [collapsed, setCollapsed] = useState(sidebarCollapsed);
  const [commandOpen, setCommandOpen] = useState(false);
  const [commandLoaded, setCommandLoaded] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  // The link the user just chose shows as the current one at once, before its page arrives.
  const [pending, setPending] = useState<{ href: string; from: string } | null>(null);
  const pendingHref = pending?.from === pathname ? pending.href : null;
  const isDesktop = useIsDesktop();
  const NotificationBell = useNotificationBell();
  const bell = (className: string) =>
    user && NotificationBell ? (
      // oxlint-disable-next-line react/static-components -- a module export kept in state once imported, not created here
      <NotificationBell className={className} />
    ) : null;

  const role = user?.activeMembership?.role;
  const homeHref = role ? roleHome[role] : "/";
  // Pages outside a role area (a notification's redirect, say) keep the navigation of the user's role.
  const inRoleArea = roleTabs(firstSegment, adminTabs).length > 0;
  const mainRoute = inRoleArea ? firstSegment : homeHref.slice(1);
  const subRoute = inRoleArea ? secondSegment : undefined;
  const tabs = roleTabs(mainRoute, adminTabs);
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

  const openCommandMenu = () => {
    setCommandLoaded(true);
    setCommandOpen(true);
  };

  const toggleSidebar = () => {
    setCollapsed((was) => {
      document.cookie = `${SIDEBAR_COOKIE}=${was ? "0" : "1"}; path=/; max-age=31536000; samesite=lax`;
      return !was;
    });
  };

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
        setCollapsed((was) => {
          document.cookie = `${SIDEBAR_COOKIE}=${was ? "0" : "1"}; path=/; max-age=31536000; samesite=lax`;
          return !was;
        });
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
      </span>
    </DropdownMenuLabel>
  );

  // Phone tab bar: the first destinations, then "More" for the rest when they don't all fit.
  const barTabs = tabs.length <= 5 && reports.length === 0 ? tabs : tabs.slice(0, 4);
  const moreTabs = tabs.slice(barTabs.length);
  const hasMore = moreTabs.length > 0 || reports.length > 0;
  const moreActive = moreTabs.some(isActive) || reportingActive;
  const commandPages: NavLinkItem[] = tabs.map((tab) => ({
    href: tabHref(mainRoute, tab),
    label: tab.label,
    icon: tab.icon,
  }));

  return (
    <div
      data-sidebar={collapsed ? "collapsed" : "expanded"}
      className="group/shell min-h-dvh bg-shell lg:grid lg:grid-cols-[15.5rem_minmax(0,1fr)] lg:data-[sidebar=collapsed]:grid-cols-[4.25rem_minmax(0,1fr)]"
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
        className="sticky top-0 hidden h-dvh flex-col gap-3 overflow-y-auto overflow-x-hidden px-3 py-3 no-scrollbar print:hidden lg:flex group-data-[sidebar=collapsed]/shell:px-2.5"
      >
        <div className="flex h-9 items-center gap-1 group-data-[sidebar=collapsed]/shell:flex-col group-data-[sidebar=collapsed]/shell:h-auto group-data-[sidebar=collapsed]/shell:gap-2">
          <Link
            href={homeHref}
            className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg px-1.5 py-1 outline-none focus-visible:ring-2 focus-visible:ring-shamiri-new-blue"
          >
            <Icons.logoMark className="size-7 shrink-0" />
            <span className="truncate font-heading text-base font-semibold tracking-tight text-shamiri-black group-data-[sidebar=collapsed]/shell:sr-only">
              Shamiri Hub
            </span>
          </Link>
          <CollapsedTooltip collapsed={collapsed} label="Expand sidebar  [">
            <button
              type="button"
              onClick={toggleSidebar}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              aria-keyshortcuts="["
              className="grid size-8 shrink-0 place-items-center rounded-md text-shamiri-text-grey transition-colors hover:bg-black/5 hover:text-shamiri-black focus-visible:ring-2 focus-visible:ring-shamiri-new-blue focus-visible:outline-none"
            >
              {collapsed ? (
                <PanelLeftOpen className="size-[1.125rem]" />
              ) : (
                <PanelLeftClose className="size-[1.125rem]" />
              )}
            </button>
          </CollapsedTooltip>
        </div>

        <CollapsedTooltip collapsed={collapsed} label="Search  ⌘K">
          <button
            type="button"
            onClick={openCommandMenu}
            onPointerEnter={() => void loadCommandMenu()}
            aria-label="Search pages and commands"
            aria-keyshortcuts="Control+K Meta+K"
            className="flex h-9 w-full shrink-0 items-center gap-2 rounded-lg bg-white px-2.5 text-sm text-shamiri-placeholder shadow-panel transition-shadow hover:shadow-md focus-visible:ring-2 focus-visible:ring-shamiri-new-blue focus-visible:outline-none group-data-[sidebar=collapsed]/shell:justify-center group-data-[sidebar=collapsed]/shell:px-0"
          >
            <Search className="size-4 shrink-0 text-shamiri-text-grey" />
            <span className="flex-1 text-left group-data-[sidebar=collapsed]/shell:hidden">
              Search…
            </span>
            <kbd className="group-data-[sidebar=collapsed]/shell:hidden">⌘K</kbd>
          </button>
        </CollapsedTooltip>

        <nav aria-label="Main" className="flex flex-col gap-0.5">
          <p className="px-2.5 pt-2 pb-1.5 text-[0.6875rem] font-medium tracking-caps text-shamiri-text-grey uppercase group-data-[sidebar=collapsed]/shell:sr-only">
            {roleLabel ?? "Menu"}
          </p>
          {tabs.map((tab) => {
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
                  <span className="truncate group-data-[sidebar=collapsed]/shell:sr-only">
                    {tab.label}
                  </span>
                </Link>
              </CollapsedTooltip>
            );
          })}
          {reports.length > 0 && (
            <DropdownMenu>
              <DropdownMenuTrigger
                data-active={reportingActive}
                className="sidebar-item cursor-pointer data-popup-open:bg-black/[0.045]"
              >
                <ChartColumn aria-hidden className="sidebar-icon size-[1.125rem] shrink-0" />
                <span className="flex-1 truncate text-left group-data-[sidebar=collapsed]/shell:sr-only">
                  Reporting
                </span>
                <ChevronRight
                  aria-hidden
                  className="size-4 text-shamiri-text-grey group-data-[sidebar=collapsed]/shell:hidden"
                />
              </DropdownMenuTrigger>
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
        </nav>

        <div className="mt-auto flex flex-col gap-2">
          {hasSwitchers && !collapsed && isDesktop && renderSwitchers("flex flex-col gap-1.5")}
          <div className="flex items-center gap-1 border-t border-black/[0.06] pt-2 group-data-[sidebar=collapsed]/shell:flex-col-reverse">
            <DropdownMenu>
              <DropdownMenuTrigger
                aria-label={displayName}
                className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 rounded-lg p-1.5 text-left outline-none transition-colors hover:bg-black/[0.045] focus-visible:ring-2 focus-visible:ring-shamiri-new-blue data-popup-open:bg-black/[0.045] group-data-[sidebar=collapsed]/shell:flex-none"
              >
                {avatar()}
                <span className="min-w-0 flex-1 group-data-[sidebar=collapsed]/shell:hidden">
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
                  className="size-4 shrink-0 text-shamiri-text-grey group-data-[sidebar=collapsed]/shell:hidden"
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

      <div className="flex min-h-dvh min-w-0 flex-col lg:py-2 lg:pr-2">
        {/* Phone top bar */}
        <header className="flex h-14 shrink-0 items-center gap-1 border-b bg-white px-3 pt-[env(safe-area-inset-top)] print:hidden lg:hidden">
          <Link
            href={homeHref}
            className="flex min-w-0 items-center gap-2 rounded-lg px-1 py-1 outline-none focus-visible:ring-2 focus-visible:ring-shamiri-new-blue"
          >
            <Icons.logoMark className="size-7 shrink-0" />
            <span className="truncate font-heading text-[1.0625rem] font-semibold tracking-tight text-shamiri-black">
              Shamiri Hub
            </span>
          </Link>
          <div className="ml-auto flex items-center gap-0.5">
            <button
              type="button"
              onClick={openCommandMenu}
              aria-label="Search pages and commands"
              className="grid size-10 place-items-center rounded-full text-shamiri-text-dark-grey transition-colors active:bg-black/5"
            >
              <Search className="size-5" />
            </button>
            {!isDesktop && bell("size-10")}
            <DropdownMenu>
              <DropdownMenuTrigger
                aria-label="Account menu"
                className="grid size-10 place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-shamiri-new-blue"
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
        </header>

        {/* overflow-clip (not -hidden): hidden makes <main> a scroll container, which breaks
            position:sticky for every descendant; clip clips without capturing sticky.
            *:min-w-0 lets a page shrink to the column, so a wide table scrolls inside itself.
            The bottom padding lets the last row and the footer scroll clear of the phone tab bar
            and the floating Sentry button. */}
        <main
          id="main-content"
          className="flex min-h-0 grow items-stretch overflow-clip bg-background-secondary *:min-w-0 pb-[calc(9rem+1px+env(safe-area-inset-bottom))] lg:rounded-xl lg:pb-20 lg:shadow-panel"
        >
          {children}
        </main>
      </div>

      {/* Phone tab bar */}
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-40 border-t bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-1px_12px_0] shadow-black/5 print:hidden lg:hidden"
      >
        <ul className="mx-auto grid h-16 max-w-xl auto-cols-fr grid-flow-col px-1">
          {barTabs.map((tab) => {
            const href = tabHref(mainRoute, tab);
            const active = isActive(tab);
            return (
              <li key={tab.segment} className="flex">
                <Link
                  href={href}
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
        />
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
