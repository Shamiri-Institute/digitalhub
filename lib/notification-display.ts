import { formatDistanceToNowStrict } from "date-fns";
import {
  ArrowLeftRight,
  ArrowUpFromLine,
  CircleCheck,
  CircleX,
  Flag,
  type LucideIcon,
  MessageSquare,
  Play,
  RotateCcw,
  UserPlus,
} from "lucide-react";

import type { NotificationType } from "#/db/enums";
import type { NotificationPage } from "#/lib/notifications";

/** How the panel shows each type. The email's copy is in lib/ticket-email.ts. */
export const NOTIFICATION_TYPES: Record<
  NotificationType,
  {
    /** The event line under the subject. */
    event: string;
    icon: LucideIcon;
    // Tones follow the activity feed; `alert` reddens an unread event's line.
    tone: string;
    alert?: boolean;
  }
> = {
  TICKET_ASSIGNED: {
    event: "Assigned to you",
    icon: UserPlus,
    tone: "bg-shamiri-new-light-blue text-shamiri-new-blue",
  },
  TICKET_ESCALATED: {
    event: "Escalated to you",
    icon: ArrowUpFromLine,
    tone: "bg-red-bg text-shamiri-light-red",
    alert: true,
  },
  TICKET_REASSIGNED: {
    event: "Reassigned to you",
    icon: ArrowLeftRight,
    tone: "bg-muted text-shamiri-text-dark-grey",
  },
  TICKET_REOPENED: {
    event: "Reopened and sent to you",
    icon: RotateCcw,
    tone: "bg-shamiri-light-orange/10 text-shamiri-dark-orange",
  },
  TICKET_RESOLVED: {
    event: "Resolved",
    icon: CircleCheck,
    tone: "bg-shamiri-light-green text-shamiri-green",
  },
  TICKET_CANCELLED: {
    event: "Cancelled",
    icon: CircleX,
    tone: "bg-muted text-shamiri-text-dark-grey",
  },
  TICKET_COMMENTED: {
    event: "New comment",
    icon: MessageSquare,
    tone: "bg-shamiri-new-light-blue text-shamiri-new-blue",
  },
  TICKET_STARTED: {
    event: "Work started",
    icon: Play,
    tone: "bg-shamiri-new-light-blue text-shamiri-new-blue",
  },
  TICKET_PRIORITY_CHANGED: {
    event: "Priority changed",
    icon: Flag,
    tone: "bg-shamiri-light-orange/10 text-shamiri-dark-orange",
  },
};

/** What a notification is about. */
export function notificationSubject(item: NotificationPage["items"][number]) {
  return {
    ref: `#${item.ticketVisibleId}`,
    title: item.ticketSubject,
    href: `/tickets/${item.ticketId}`,
  };
}

/** "now", "4m", "3h", "2d", "5mo", "1y". */
export function shortTimeAgo(date: Date) {
  const [amount, unit = ""] = formatDistanceToNowStrict(date).split(" ");
  if (unit.startsWith("second")) return "now";
  return `${amount}${unit.startsWith("month") ? "mo" : unit.charAt(0)}`;
}
