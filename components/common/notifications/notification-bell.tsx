"use client";

import { Drawer } from "@base-ui/react/drawer";
import { format } from "date-fns";
import {
  ArrowLeftRight,
  ArrowUp,
  Ban,
  Bell,
  Check,
  Flag,
  type LucideIcon,
  MessageSquare,
  Play,
  RotateCcw,
  UserPlus,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { NOTIFICATIONS_CHANGED } from "#/components/common/notifications/mark-subject-read";
import { Button } from "#/components/ui/button";
import { Skeleton } from "#/components/ui/skeleton";
import { toast, toastOnError } from "#/components/ui/use-toast";
import {
  getNotifications,
  getUnreadNotificationCount,
  readNotifications,
} from "#/lib/actions/notifications";
import type { NotificationItem } from "#/lib/notifications/inbox";
import type { NotificationIcon, NotificationTone } from "#/lib/notifications/registry";
import { timeAgo } from "#/lib/notifications/time-ago";
import { cn } from "#/lib/utils";

const COUNT_INTERVAL_MS = 60_000;

function failed(message: string) {
  toast({ variant: "destructive", description: message });
}

export function NotificationBell({ className }: { className?: string }) {
  const [count, setCount] = useState(0);
  const [items, setItems] = useState<NotificationItem[] | null>(null);
  const [next, setNext] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  // Bumped each time the panel opens, so a page requested before then is dropped, not appended.
  const opening = useRef(0);
  const closeButton = useRef<HTMLButtonElement>(null);

  const refreshCount = async () => {
    try {
      const response = await getUnreadNotificationCount();
      if (response.success) setCount(response.data ?? 0);
    } catch {
      // Offline or a deploy in progress: the next tick or focus tries again.
    }
  };

  // effect: the count is kept current from a timer, window focus and other components' events
  useEffect(() => {
    const refresh = () => void refreshCount();
    const tick = () => {
      if (document.visibilityState === "visible") refresh();
    };
    refresh();
    const timer = setInterval(tick, COUNT_INTERVAL_MS);
    window.addEventListener("focus", refresh);
    window.addEventListener(NOTIFICATIONS_CHANGED, refresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
      window.removeEventListener(NOTIFICATIONS_CHANGED, refresh);
    };
  }, []);

  const load = async (after?: string) => {
    const opened = opening.current;
    setLoading(true);
    setLoadFailed(false);
    try {
      const response = await getNotifications(after);
      if (opened !== opening.current) return;
      if (!response.success || !response.data) {
        setLoadFailed(true);
        return failed(response.message);
      }
      const page = response.data;
      setItems((loaded) => (after && loaded ? [...loaded, ...page.items] : page.items));
      setNext(page.next);
    } catch {
      if (opened !== opening.current) return;
      setLoadFailed(true);
      failed("Sorry, could not load your notifications.");
    } finally {
      if (opened === opening.current) setLoading(false);
    }
  };

  const open = () => {
    opening.current += 1;
    setItems(null);
    setNext(null);
    void load();
    void refreshCount();
  };

  const markAllRead = async (newest: string) => {
    // Only up to the newest shown: one that arrived after the panel loaded stays unread.
    const response = await readNotifications(newest);
    if (!response.success) return failed(response.message);
    const now = new Date();
    setItems((loaded) => loaded?.map((item) => ({ ...item, readAt: item.readAt ?? now })) ?? null);
    void refreshCount();
    // The button disappears with nothing left to mark, so focus moves somewhere that stays.
    closeButton.current?.focus();
  };

  const newest = items?.[0]?.id;
  const unread = items?.filter((item) => !item.readAt) ?? [];
  const read = items?.filter((item) => item.readAt) ?? [];
  const label = count > 99 ? "99+" : String(count);
  const message = (text: string) => (
    <p className="text-center text-sm text-muted-foreground">{text}</p>
  );

  return (
    <Drawer.Root
      swipeDirection="right"
      onOpenChange={(isOpen) => {
        if (isOpen) open();
      }}
    >
      <Drawer.Trigger
        render={
          <Button
            variant="ghost"
            size="icon"
            aria-label={count > 0 ? `Notifications, ${label} unread` : "Notifications"}
            className={cn(
              "relative text-shamiri-text-grey hover:bg-black/5 hover:text-shamiri-black",
              className,
            )}
          />
        }
      >
        <Bell className="size-[1.125rem]" />
        {count > 0 && (
          <span className="absolute top-0.5 right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-shamiri-light-red px-1 text-[0.625rem] leading-none font-semibold tabular-nums text-white ring-2 ring-white">
            {label}
          </span>
        )}
      </Drawer.Trigger>
      <Drawer.Portal>
        <Drawer.Backdrop className="fixed inset-0 z-50 bg-black/30 transition-opacity duration-300 data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <Drawer.Viewport className="fixed inset-0 z-50 flex justify-end">
          <Drawer.Popup
            // Not "Mark all as read": a second Enter from the bell would clear everything.
            initialFocus={closeButton}
            className="flex h-full w-full max-w-md flex-col bg-background shadow-dialog outline-none [transform:translateX(var(--drawer-swipe-movement-x))] transition-transform duration-300 data-ending-style:[transform:translateX(100%)] data-starting-style:[transform:translateX(100%)] sm:border-l"
          >
            <div className="flex items-center justify-between gap-2 border-b px-4 py-3">
              <Drawer.Title className="text-base font-semibold">Notifications</Drawer.Title>
              <div className="flex items-center gap-1">
                {/* The count, not the loaded rows: unread ones can sit past the pages loaded. Needs a
                    row shown, as the cutoff: while loading, any unread would be newer than it. */}
                {newest && (count > 0 || unread.length > 0) && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => toastOnError(() => markAllRead(newest))()}
                  >
                    Mark all as read
                  </Button>
                )}
                <Drawer.Close
                  ref={closeButton}
                  render={<Button variant="ghost" size="icon" aria-label="Close notifications" />}
                >
                  <X className="size-4" />
                </Drawer.Close>
              </div>
            </div>
            <Drawer.Content className="flex-1 overflow-y-auto overscroll-contain">
              {items === null && loadFailed ? (
                <div className="space-y-3 px-4 py-10 text-center">
                  {message("Your notifications couldn't be loaded.")}
                  <Button variant="outline" size="sm" onClick={() => void load()}>
                    Try again
                  </Button>
                </div>
              ) : items === null ? (
                <div aria-busy="true" className="pt-9">
                  <span className="sr-only">Loading notifications</span>
                  {[0, 1, 2].map((row) => (
                    <div key={row} aria-hidden className="flex gap-3 px-4 py-3">
                      <Skeleton className="size-8 shrink-0 rounded-full" />
                      <div className="flex-1 space-y-2 py-0.5">
                        <Skeleton className="h-3.5 w-3/4" />
                        <Skeleton className="h-3.5 w-1/2" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <>
                  {items.length === 0 && !next && (
                    <div className="flex flex-col items-center gap-3 px-4 py-10">
                      <Bell aria-hidden className="size-8 text-shamiri-text-grey/60" />
                      {message("No notifications yet.")}
                    </div>
                  )}
                  <Section title="New" items={unread} />
                  <Section title="Earlier" items={read} />
                  {/* A page can come back empty when its subjects are gone, so keep going while
                      there is a next page. */}
                  {next && (
                    <div className="px-4 py-3">
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full"
                        loading={loading}
                        disabled={loading}
                        onClick={() => void load(next)}
                      >
                        Show more
                      </Button>
                    </div>
                  )}
                </>
              )}
            </Drawer.Content>
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  );
}

const ICONS: Record<NotificationIcon, LucideIcon> = {
  assigned: UserPlus,
  escalated: ArrowUp,
  reassigned: ArrowLeftRight,
  reopened: RotateCcw,
  resolved: Check,
  started: Play,
  priority: Flag,
  cancelled: Ban,
  comment: MessageSquare,
};

const TONES: Record<NotificationTone, string> = {
  blue: "bg-shamiri-new-light-blue text-shamiri-new-blue",
  orange: "bg-shamiri-light-orange/10 text-shamiri-dark-orange",
  green: "bg-shamiri-light-green text-shamiri-green",
  grey: "bg-secondary text-shamiri-text-dark-grey",
};

function Section({ title, items }: { title: string; items: NotificationItem[] }) {
  if (items.length === 0) return null;
  return (
    <section aria-label={title}>
      <h3 className="px-4 pt-4 pb-1 text-xs font-medium text-muted-foreground uppercase">
        {title}
      </h3>
      <ul className="divide-y border-y">
        {items.map((item) => {
          const Icon = ICONS[item.icon];
          const unread = !item.readAt;
          const when = timeAgo(item.createdAt);
          const textId = `notification-${item.id}`;
          return (
            <li key={item.id}>
              {/* A plain link: the route marks the notification read and may switch role, so it
                  must not be prefetched, and a full load picks up the new role. */}
              <a
                href={`/notifications/${item.id}`}
                // Named from its own text, so a screen reader hears what is shown, in the same order.
                aria-labelledby={textId}
                className="flex gap-3 px-4 py-3 transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-shamiri-new-blue focus-visible:outline-none focus-visible:ring-inset"
              >
                <span
                  aria-hidden
                  className={cn(
                    "relative flex size-8 shrink-0 items-center justify-center rounded-full",
                    TONES[item.tone],
                  )}
                >
                  <Icon className="size-4" />
                  {unread && (
                    <span className="absolute -top-0.5 -right-0.5 size-2.5 rounded-full bg-shamiri-new-blue ring-2 ring-background" />
                  )}
                </span>
                <span id={textId} className="min-w-0 flex-1 text-sm leading-5">
                  <span className="flex items-baseline justify-between gap-2">
                    <span className={unread ? "font-medium" : "text-foreground/80"}>
                      <strong className="font-semibold text-foreground">
                        {item.actorName ?? "Someone"}
                      </strong>{" "}
                      {item.line}
                    </span>
                    <time
                      dateTime={item.createdAt.toISOString()}
                      title={format(item.createdAt, "d MMM yyyy, HH:mm")}
                      className={cn(
                        "shrink-0 text-xs tabular-nums",
                        unread ? "font-semibold text-shamiri-new-blue" : "text-muted-foreground",
                      )}
                    >
                      <span aria-hidden>{when.short}</span>
                      <span className="sr-only">, {when.long}</span>
                    </time>
                  </span>
                  <span className="mt-0.5 block truncate text-muted-foreground">
                    <span className="tabular-nums">{item.ref}</span> · {item.title}
                    {unread && <span className="sr-only">, unread</span>}
                  </span>
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
