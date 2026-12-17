"use client";

import { Drawer } from "@base-ui/react/drawer";
import { formatDistanceToNowStrict } from "date-fns";
import { Bell, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { NOTIFICATIONS_CHANGED } from "#/components/common/notifications/mark-subject-read";
import { Button } from "#/components/ui/button";
import { toast, toastOnError } from "#/components/ui/use-toast";
import {
  getNotifications,
  getUnreadNotificationCount,
  readNotifications,
} from "#/lib/actions/notifications";
import type { NotificationItem } from "#/lib/notifications/inbox";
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

  const markAllRead = async () => {
    const response = await readNotifications();
    if (!response.success) return failed(response.message);
    const now = new Date();
    setItems((loaded) => loaded?.map((item) => ({ ...item, readAt: item.readAt ?? now })) ?? null);
    setCount(0);
  };

  const unread = items?.filter((item) => !item.readAt) ?? [];
  const read = items?.filter((item) => item.readAt) ?? [];
  const label = count > 99 ? "99+" : String(count);
  const message = (text: string) => (
    <p className="px-4 py-8 text-center text-sm text-muted-foreground">{text}</p>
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
            className={cn("relative", className)}
          />
        }
      >
        <Bell className="size-5" />
        {count > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-shamiri-light-red px-1 text-[0.625rem] leading-none font-semibold text-white">
            {label}
          </span>
        )}
      </Drawer.Trigger>
      <Drawer.Portal>
        <Drawer.Backdrop className="fixed inset-0 z-50 bg-black/30 transition-opacity duration-300 data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <Drawer.Viewport className="fixed inset-0 z-50 flex justify-end">
          <Drawer.Popup className="flex h-full w-full max-w-md flex-col bg-background shadow-xl outline-none [transform:translateX(var(--drawer-swipe-movement-x))] transition-transform duration-300 data-ending-style:[transform:translateX(100%)] data-starting-style:[transform:translateX(100%)] sm:border-l">
            <div className="flex items-center justify-between gap-2 border-b px-4 py-3">
              <Drawer.Title className="text-base font-semibold">Notifications</Drawer.Title>
              <div className="flex items-center gap-1">
                {/* The count, not the loaded rows: unread ones can sit past the pages loaded. */}
                {(count > 0 || unread.length > 0) && (
                  <Button variant="ghost" size="sm" onClick={toastOnError(markAllRead)}>
                    Mark all as read
                  </Button>
                )}
                <Drawer.Close
                  render={<Button variant="ghost" size="icon" aria-label="Close notifications" />}
                >
                  <X className="size-4" />
                </Drawer.Close>
              </div>
            </div>
            <Drawer.Content className="flex-1 overflow-y-auto overscroll-contain">
              {items === null && loadFailed ? (
                <div className="space-y-3 px-4 py-8 text-center">
                  {message("Your notifications couldn't be loaded.")}
                  <Button variant="outline" size="sm" onClick={() => void load()}>
                    Try again
                  </Button>
                </div>
              ) : items === null ? (
                message("Loading…")
              ) : (
                <>
                  {items.length === 0 && !next && message("No notifications yet.")}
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

function Section({ title, items }: { title: string; items: NotificationItem[] }) {
  if (items.length === 0) return null;
  return (
    <section aria-label={title}>
      <h3 className="px-4 pt-4 pb-1 text-xs font-medium text-muted-foreground uppercase">
        {title}
      </h3>
      <ul>
        {items.map((item) => (
          <li key={item.id}>
            {/* A plain link: the route marks the notification read and may switch role, so it
                must not be prefetched, and a full load picks up the new role. */}
            <a
              href={`/notifications/${item.id}`}
              className="flex gap-3 px-4 py-3 hover:bg-accent focus-visible:bg-accent focus-visible:outline-none"
            >
              <span
                aria-hidden
                className={cn(
                  "mt-1.5 size-2 shrink-0 rounded-full",
                  item.readAt ? "bg-transparent" : "bg-shamiri-new-blue",
                )}
              />
              <span className="min-w-0 flex-1 space-y-0.5 text-sm">
                <strong className="font-medium">{item.actorName ?? "Someone"}</strong> {item.line}
                <span className="block truncate text-muted-foreground">
                  {item.ref} · {item.title}
                </span>
                <span className="block text-xs text-muted-foreground">
                  {formatDistanceToNowStrict(item.createdAt, { addSuffix: true })}
                </span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
