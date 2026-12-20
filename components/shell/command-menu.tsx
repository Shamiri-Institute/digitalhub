"use client";

import { Cookie, CornerDownLeft, LogOut, UserRound } from "lucide-react";
import { useRouter } from "next/navigation";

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
import { signOut } from "#/lib/auth-client";

/**
 * Every page of the role, and the account's actions, one search away: ⌘K (Ctrl+K) anywhere, or
 * the search field at the top of the sidebar. Loaded the first time it opens.
 */
export function CommandMenu({
  open,
  onOpenChange,
  pages,
  reports,
  onOpenProfile,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pages: NavLinkItem[];
  reports: NavLinkItem[];
  onOpenProfile: () => void;
}) {
  const router = useRouter();
  const run = (action: () => void) => {
    onOpenChange(false);
    action();
  };

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <CommandInput placeholder="Go to a page or run a command…" aria-label="Command menu search" />
      <CommandList>
        <CommandEmpty>Nothing matches that. Try another word.</CommandEmpty>
        <CommandGroup heading="Pages">
          {pages.map((page) => (
            <CommandItem
              key={page.href}
              value={`${page.label} ${page.href}`}
              onSelect={() => run(() => router.push(page.href))}
            >
              <page.icon />
              {page.label}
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
