"use client";

import { Drawer } from "@base-ui/react/drawer";
import { format } from "date-fns";
import {
  ArrowLeftRight,
  ArrowUpFromLine,
  Bell,
  CircleCheck,
  CircleX,
  Flag,
  type LucideIcon,
  MessageSquare,
  Play,
  RotateCcw,
  UserPlus,
  X,
} from "lucide-react";
import Link from "next/link";
import { useId, useState } from "react";

import { ActionButton, toastResponse } from "#/components/common/action-button";
import { NOTIFICATION_EVENT } from "#/components/common/ticket/format";
import { Button } from "#/components/ui/button";
import { toastOnError } from "#/components/ui/use-toast";
import { listEarlierNotifications, markNotificationsRead } from "#/lib/actions/notifications";
import { notificationSubject, shortTimeAgo } from "#/lib/notification-display";
import type { NotificationType } from "#/db/enums";
import type { NotificationPage, Notifications, NotificationView } from "#/lib/notifications";
import { cn } from "#/lib/utils";

type NotificationItem = NotificationPage["items"][number];

// Icons and tones follow the ticket activity feed; `alert` reddens an unread event's line.
const EVENT_ICON: Record<NotificationType, { icon: LucideIcon; tone: string; alert?: boolean }> = {
  TICKET_ASSIGNED: { icon: UserPlus, tone: "bg-shamiri-new-light-blue text-shamiri-new-blue" },
  TICKET_ESCALATED: {
    icon: ArrowUpFromLine,
    tone: "bg-red-bg text-shamiri-light-red",
    alert: true,
  },
  TICKET_REASSIGNED: { icon: ArrowLeftRight, tone: "bg-muted text-shamiri-text-dark-grey" },
  TICKET_REOPENED: { icon: RotateCcw, tone: "bg-shamiri-light-orange/10 text-shamiri-dark-orange" },
  TICKET_RESOLVED: { icon: CircleCheck, tone: "bg-shamiri-light-green text-shamiri-green" },
  TICKET_CANCELLED: { icon: CircleX, tone: "bg-muted text-shamiri-text-dark-grey" },
  TICKET_COMMENTED: {
    icon: MessageSquare,
    tone: "bg-shamiri-new-light-blue text-shamiri-new-blue",
  },
  TICKET_STARTED: { icon: Play, tone: "bg-shamiri-new-light-blue text-shamiri-new-blue" },
  TICKET_PRIORITY_CHANGED: {
    icon: Flag,
    tone: "bg-shamiri-light-orange/10 text-shamiri-dark-orange",
  },
};

export function NotificationBell({ notifications }: { notifications: Notifications }) {
  const { unread, pages } = notifications;
  const [open, setOpen] = useState(false);
  const [more, setMore] = useState<{
    after: Notifications;
    pages: Partial<Record<NotificationView, NotificationPage>>;
  }>();
  const [loading, setLoading] = useState(false);
  // A refresh brings new first pages, which pages loaded after the old ones no longer follow.
  const loadedPages = more?.after === notifications ? more.pages : {};
  const newItems = [...pages.unread.items, ...(loadedPages.unread?.items ?? [])];
  const moreNew = loadedPages.unread?.hasEarlier ?? pages.unread.hasEarlier;
  // Earlier waits until New is complete, so nothing is ever added above what is on screen.
  const earlierItems = moreNew ? [] : [...pages.read.items, ...(loadedPages.read?.items ?? [])];
  const moreEarlier = loadedPages.read?.hasEarlier ?? pages.read.hasEarlier;

  const showMore = toastOnError(async () => {
    const view: NotificationView = moreNew ? "unread" : "read";
    const last = (view === "unread" ? newItems : earlierItems).at(-1);
    if (!last) return;
    setLoading(true);
    try {
      const response = await listEarlierNotifications(view, last.id);
      if (!response.data) return toastResponse(response);
      setMore({
        after: notifications,
        pages: {
          ...loadedPages,
          [view]: {
            items: [...(loadedPages[view]?.items ?? []), ...response.data.items],
            hasEarlier: response.data.hasEarlier,
          },
        },
      });
    } finally {
      setLoading(false);
    }
  });

  return (
    <Drawer.Root swipeDirection="right" open={open} onOpenChange={setOpen}>
      <Drawer.Trigger
        render={
          <Button
            variant="outline"
            size="sm"
            aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
            // The hit area reaches 44px on touch screens without changing the header's 32px row.
            className="relative bg-white after:absolute after:-inset-1.5"
          />
        }
      >
        <Bell className="text-muted-foreground size-4" />
        {unread > 0 && (
          <span className="bg-shamiri-new-blue absolute -top-1.5 -right-1.5 min-w-5 rounded-full px-1 text-center text-xs leading-5 font-semibold text-white tabular-nums">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </Drawer.Trigger>
      <Drawer.Portal>
        <Drawer.Backdrop className="fixed inset-0 z-50 bg-black/40 opacity-[calc(1-var(--drawer-swipe-progress,0))] transition-opacity duration-300 data-ending-style:opacity-0 data-starting-style:opacity-0 data-swiping:transition-none motion-reduce:transition-none" />
        <Drawer.Viewport className="fixed inset-0 z-50 flex justify-end">
          <Drawer.Popup className="bg-background flex h-dvh w-full max-w-md translate-x-(--drawer-swipe-movement-x) flex-col shadow-xl transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] outline-none data-ending-style:translate-x-full data-starting-style:translate-x-full data-swiping:transition-none motion-reduce:transition-none min-[28rem]:border-l">
            <Drawer.Content className="flex min-h-0 flex-1 flex-col">
              <div className="flex items-center gap-1 border-b py-2 pr-2 pl-4">
                <Drawer.Title className="font-heading mr-auto text-lg">Notifications</Drawer.Title>
                {unread > 0 && (
                  <ActionButton
                    variant="ghost"
                    size="sm"
                    className="pointer-coarse:h-11"
                    action={markNotificationsRead}
                    toastSuccess={false}
                  >
                    Mark all as read
                  </ActionButton>
                )}
                <Drawer.Close
                  render={
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Close notifications"
                      className="pointer-coarse:size-11"
                    />
                  }
                >
                  <X className="size-4" />
                </Drawer.Close>
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
                {newItems.length === 0 && earlierItems.length === 0 && !moreEarlier ? (
                  <div className="px-6 py-12 text-center">
                    <p className="text-sm font-medium">No notifications yet</p>
                    <p className="text-muted-foreground mt-1 text-sm">
                      When something needs your attention, such as a ticket assigned to you, it
                      shows up here.
                    </p>
                  </div>
                ) : (
                  <>
                    {newItems.length > 0 && (
                      <NotificationSection
                        title="New"
                        items={newItems}
                        onOpen={() => setOpen(false)}
                      />
                    )}
                    {earlierItems.length > 0 && (
                      <NotificationSection
                        title="Earlier"
                        items={earlierItems}
                        onOpen={() => setOpen(false)}
                      />
                    )}
                  </>
                )}
                {(moreNew || moreEarlier) && (
                  <div className="flex justify-center p-3">
                    <Button
                      variant="ghost"
                      size="sm"
                      loading={loading}
                      onClick={showMore}
                      className="pointer-coarse:h-11 pointer-coarse:px-4"
                    >
                      Show more
                    </Button>
                  </div>
                )}
              </div>
            </Drawer.Content>
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  );
}

function NotificationSection({
  title,
  items,
  onOpen,
}: {
  title: string;
  items: NotificationItem[];
  onOpen: () => void;
}) {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId}>
      <h3
        id={headingId}
        className="bg-background text-muted-foreground sticky top-0 z-10 px-4 pt-3 pb-1 text-xs font-medium"
      >
        {title}
      </h3>
      <ul>
        {items.map((item) => (
          <NotificationRow key={item.id} item={item} onOpen={onOpen} />
        ))}
      </ul>
    </section>
  );
}

function NotificationRow({ item, onOpen }: { item: NotificationItem; onOpen: () => void }) {
  const subject = notificationSubject(item);
  const { icon: Icon, tone, alert } = EVENT_ICON[item.type];
  return (
    <li className="hover:bg-accent has-focus-visible:bg-accent relative grid grid-cols-[2rem_1fr_auto] gap-x-3 px-4 py-2.5 transition-colors">
      <span
        aria-hidden
        className={cn(
          "grid size-8 place-items-center rounded-full",
          tone,
          item.read && "opacity-80 saturate-50",
        )}
      >
        <Icon className="size-4" />
      </span>
      <div className="min-w-0">
        {/* The link covers the whole row; its name stays the subject alone. */}
        <Link
          href={subject.href}
          onClick={onOpen}
          className="focus-visible:after:ring-shamiri-new-blue line-clamp-2 text-sm outline-none after:absolute after:inset-0 focus-visible:after:ring-2 focus-visible:after:ring-inset"
        >
          {!item.read && <span className="sr-only">Unread: </span>}
          <span className="text-muted-foreground tabular-nums">{subject.ref}</span>{" "}
          <span className={item.read ? undefined : "font-semibold"}>{subject.title}</span>
        </Link>
        <p
          className={cn(
            "text-sm",
            item.read && "text-muted-foreground",
            !item.read && alert && "text-shamiri-light-red font-medium",
          )}
        >
          {NOTIFICATION_EVENT[item.type]}
          {item.actorName && ` by ${item.actorName}`}
        </p>
      </div>
      <div className="flex flex-col items-end gap-1.5 pt-0.5">
        <time
          dateTime={item.createdAt.toISOString()}
          title={format(item.createdAt, "d MMM yyyy, HH:mm")}
          className="text-muted-foreground text-xs tabular-nums"
          suppressHydrationWarning
        >
          {shortTimeAgo(item.createdAt)}
        </time>
        {!item.read && <span aria-hidden className="bg-shamiri-new-blue size-2 rounded-full" />}
      </div>
    </li>
  );
}
