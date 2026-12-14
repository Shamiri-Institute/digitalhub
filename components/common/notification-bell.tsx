"use client";

import { formatDistanceToNowStrict } from "date-fns";
import { Bell } from "lucide-react";
import Link from "next/link";

import { ActionButton } from "#/components/common/action-button";
import { Button } from "#/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "#/components/ui/dropdown-menu";
import { NOTIFICATION_TEXT } from "#/components/common/ticket/format";
import { markNotificationsRead } from "#/lib/actions/notifications";
import type { Notifications } from "#/lib/notifications";
import { cn } from "#/lib/utils";

export function NotificationBell({ notifications }: { notifications: Notifications }) {
  const { unread, items } = notifications;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="outline"
            size="sm"
            aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
            className="relative bg-white"
          />
        }
      >
        <Bell className="text-muted-foreground size-4" />
        {unread > 0 && (
          <span className="bg-shamiri-new-blue absolute -top-1.5 -right-1.5 min-w-5 rounded-full px-1 text-center text-xs leading-5 font-semibold text-white">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[calc(100vw-2rem)] max-w-sm">
        <DropdownMenuLabel className="flex items-center justify-between gap-2">
          Notifications
          {unread > 0 && (
            <ActionButton
              variant="link"
              size="sm"
              className="h-auto p-0"
              action={markNotificationsRead}
            >
              Mark all as read
            </ActionButton>
          )}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {items.length === 0 ? (
          <p className="text-muted-foreground px-2 py-6 text-center text-sm">
            No notifications yet
          </p>
        ) : (
          <div className="max-h-96 overflow-y-auto">
            {items.map((item) => (
              <DropdownMenuItem
                key={item.id}
                className="flex-col items-start gap-0.5 py-2"
                render={<Link href={`/tickets/${item.ticketId}`} />}
              >
                <span className={cn("text-sm", !item.read && "font-semibold")}>
                  {!item.read && <span className="sr-only">Unread: </span>}
                  Ticket #{item.ticketVisibleId} {item.ticketSubject} {NOTIFICATION_TEXT[item.type]}
                </span>
                <span className="text-muted-foreground text-xs" suppressHydrationWarning>
                  {item.actorName && `${item.actorName} · `}
                  {formatDistanceToNowStrict(item.createdAt, { addSuffix: true })}
                </span>
              </DropdownMenuItem>
            ))}
          </div>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
