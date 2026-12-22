"use client";

import {
  AlertCircle,
  Building2,
  CircleUser,
  Cookie,
  CornerDownLeft,
  GraduationCap,
  LifeBuoy,
  LogOut,
  type LucideIcon,
  RotateCcw,
  School,
  Send,
  UserRound,
  Users,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { openCookieSettings } from "#/components/common/cookie-consent";
import type { NavLinkItem } from "#/components/shell/nav-config";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
} from "#/components/ui/command";
import { toastOnError } from "#/components/ui/use-toast";
import { searchWorkspace, type WorkspaceHit } from "#/lib/actions/workspace-search";
import { signOut } from "#/lib/auth-client";

const kinds: { kind: WorkspaceHit["kind"]; heading: string; icon: LucideIcon }[] = [
  { kind: "hub", heading: "Hubs", icon: Building2 },
  { kind: "school", heading: "Schools", icon: School },
  { kind: "fellow", heading: "Fellows", icon: CircleUser },
  { kind: "supervisor", heading: "Supervisors", icon: Users },
  { kind: "student", heading: "Students", icon: GraduationCap },
  { kind: "referral", heading: "Referrals", icon: Send },
];

type SearchState =
  | { status: "idle"; term: string; hits: WorkspaceHit[] }
  | { status: "error"; term: string; hits: [] };

/** The server's matches for what is typed, with explicit error recovery so failures never hang. */
function useWorkspaceSearch(search: string, enabled: boolean) {
  const term = search.trim();
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<SearchState>({ status: "idle", term: "", hits: [] });

  // effect: asks the server for matching records 180ms after the last keystroke
  useEffect(() => {
    if (!enabled || term.length < 2) return;
    let live = true;
    const timer = setTimeout(() => {
      searchWorkspace(term)
        .then((hits) => {
          if (live) setResult({ status: "idle", term, hits });
        })
        .catch(() => {
          if (live) setResult({ status: "error", term, hits: [] });
        });
    }, 180);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [term, enabled, attempt]);

  const asked = enabled && term.length >= 2;
  const settled = asked && result.term === term;
  return {
    hits: settled && result.status === "idle" ? result.hits : [],
    searching: asked && !settled,
    failed: settled && result.status === "error",
    retry: () => {
      setResult({ status: "idle", term: "", hits: [] });
      setAttempt((count) => count + 1);
    },
  };
}

/**
 * The role's records (schools, people) and every page and account action, one search away: ⌘K
 * (Ctrl+K) anywhere, or the search field at the top of the sidebar. Loaded the first time it opens.
 */
export function CommandMenu({
  open,
  onOpenChange,
  pages,
  reports,
  onOpenProfile,
  onOpenHelp,
  onSelectRecord,
  currentHref,
  searchesRecords,
  searchPlaceholder,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pages: NavLinkItem[];
  reports: NavLinkItem[];
  onOpenProfile: () => void;
  onOpenHelp: () => void;
  onSelectRecord: (record: WorkspaceHit) => void;
  /** The page the user is on, marked in the list. */
  currentHref: string | null;
  /** Whether the role's records can be searched; otherwise only pages and actions are. */
  searchesRecords: boolean;
  searchPlaceholder?: string;
}) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const { hits, searching, failed, retry } = useWorkspaceSearch(search, searchesRecords);
  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) setSearch("");
    onOpenChange(nextOpen);
  };
  const run = (action: () => void) => {
    handleOpenChange(false);
    action();
  };

  return (
    <CommandDialog open={open} onOpenChange={handleOpenChange}>
      <CommandInput
        value={search}
        onValueChange={setSearch}
        placeholder={
          searchPlaceholder ??
          (searchesRecords ? "Search schools, people and pages…" : "Go to a page or run a command…")
        }
        aria-label="Command menu search"
      />
      <CommandList>
        {searching && (
          <p aria-live="polite" className="px-3.5 py-1.5 text-xs text-shamiri-text-grey">
            Searching records…
          </p>
        )}
        {failed && (
          <div
            role="alert"
            className="mx-2 my-2 flex items-center justify-between gap-3 rounded-lg border border-red-border bg-red-bg px-3 py-2 text-xs text-red-base"
          >
            <span className="flex items-center gap-2">
              <AlertCircle aria-hidden className="size-4 shrink-0" />
              Couldn&apos;t search records. Check your connection and try again.
            </span>
            <button
              type="button"
              onClick={retry}
              className="inline-flex shrink-0 items-center gap-1 rounded-md border border-red-border bg-white px-2 py-1 font-medium text-shamiri-black hover:bg-background-secondary"
            >
              <RotateCcw aria-hidden className="size-3" />
              Retry
            </button>
          </div>
        )}
        <CommandEmpty>
          {searching
            ? "Searching…"
            : failed
              ? "Record search unavailable right now."
              : "Nothing matches that. Try another word."}
        </CommandEmpty>
        {kinds.map(({ kind, heading, icon: Icon }) => {
          const ofKind = hits.filter((hit) => hit.kind === kind);
          if (ofKind.length === 0) return null;
          return (
            <CommandGroup key={kind} heading={heading} forceMount>
              {ofKind.map((hit) => (
                <CommandItem
                  key={`${kind}-${hit.id}`}
                  // Always shown: the server matched it, and cmdk's own scoring must not hide it.
                  forceMount
                  value={`${kind} ${hit.id} ${hit.label}`}
                  onSelect={() =>
                    run(() => {
                      if (hit.preview) {
                        onSelectRecord(hit);
                      } else {
                        router.push(hit.href);
                      }
                    })
                  }
                >
                  <Icon />
                  <span className="min-w-0 truncate">{hit.label}</span>
                  {hit.detail && (
                    <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                      {hit.detail}
                    </span>
                  )}
                  {hit.preview && (
                    <span className="ml-auto shrink-0 rounded bg-background-secondary px-1.5 py-0.5 text-[0.6875rem] font-medium text-shamiri-text-grey">
                      Quick view
                    </span>
                  )}
                </CommandItem>
              ))}
            </CommandGroup>
          );
        })}
        <CommandGroup heading="Pages">
          {pages.map((page) => (
            <CommandItem
              key={page.href}
              value={`${page.label} ${page.href}`}
              onSelect={() => run(() => router.push(page.href))}
            >
              <page.icon />
              {page.label}
              {page.href === currentHref && (
                <span className="text-xs text-muted-foreground">Current page</span>
              )}
              <CommandShortcut aria-hidden>
                <CornerDownLeft className="size-3.5 opacity-0 transition-opacity in-aria-selected:opacity-100" />
              </CommandShortcut>
            </CommandItem>
          ))}
        </CommandGroup>
        {reports.length > 0 && (
          <CommandGroup heading="Reports">
            {reports.map((page) => (
              <CommandItem
                key={page.href}
                value={`${page.label} report ${page.href}`}
                onSelect={() => run(() => router.push(page.href))}
              >
                <page.icon />
                {page.label}
              </CommandItem>
            ))}
          </CommandGroup>
        )}
        <CommandGroup heading="Account">
          <CommandItem value="My profile account" onSelect={() => run(onOpenProfile)}>
            <UserRound />
            My profile
          </CommandItem>
          <CommandItem value="Cookie settings privacy" onSelect={() => run(openCookieSettings)}>
            <Cookie />
            Cookie settings
          </CommandItem>
          <CommandItem value="Get help support contact problem" onSelect={() => run(onOpenHelp)}>
            <LifeBuoy />
            Get help
          </CommandItem>
          <CommandItem value="Sign out log out" onSelect={() => run(toastOnError(signOut))}>
            <LogOut />
            Sign out
          </CommandItem>
        </CommandGroup>
      </CommandList>
      <div className="hidden items-center gap-4 border-t bg-background-secondary px-3.5 py-2 text-xs text-muted-foreground sm:flex">
        <span className="flex items-center gap-1.5">
          <kbd>↑</kbd>
          <kbd>↓</kbd> to move
        </span>
        <span className="flex items-center gap-1.5">
          <kbd>↵</kbd> to open
        </span>
        <span className="flex items-center gap-1.5">
          <kbd>esc</kbd> to close
        </span>
      </div>
    </CommandDialog>
  );
}
