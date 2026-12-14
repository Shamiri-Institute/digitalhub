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

/** Everything the panel and the email say about each type, so a new type is added in one place. */
export const NOTIFICATION_TYPES: Record<
  NotificationType,
  {
    /** The panel's event line under the subject. */
    event: string;
    /** Follows the ticket's subject: "Laptop won't start was escalated to you". */
    text: string;
    /** What the actor did, said to the reader in the email. */
    headline?: string;
    /** Why the reader got the email; the new holder's reason when absent. */
    why?: string;
    /** Progress the creator may like to see, but not worth an email. */
    inAppOnly?: boolean;
    icon: LucideIcon;
    // Tones follow the activity feed; `alert` reddens an unread event's line.
    tone: string;
    alert?: boolean;
  }
> = {
  TICKET_ASSIGNED: {
    event: "Assigned to you",
    text: "was assigned to you",
    headline: "sent you a new ticket",
    icon: UserPlus,
    tone: "bg-shamiri-new-light-blue text-shamiri-new-blue",
  },
  TICKET_ESCALATED: {
    event: "Escalated to you",
    text: "was escalated to you",
    headline: "escalated a ticket to you",
    icon: ArrowUpFromLine,
    tone: "bg-red-bg text-shamiri-light-red",
    alert: true,
  },
  TICKET_REASSIGNED: {
    event: "Reassigned to you",
    text: "was reassigned to you",
    headline: "reassigned a ticket to you",
    icon: ArrowLeftRight,
    tone: "bg-muted text-shamiri-text-dark-grey",
  },
  TICKET_REOPENED: {
    event: "Reopened and sent to you",
    text: "was reopened and sent to you",
    headline: "reopened a ticket and sent it to you",
    icon: RotateCcw,
    tone: "bg-shamiri-light-orange/10 text-shamiri-dark-orange",
  },
  TICKET_RESOLVED: {
    event: "Resolved",
    text: "was resolved",
    headline: "resolved your ticket",
    why: "You got this because you raised this ticket.",
    icon: CircleCheck,
    tone: "bg-shamiri-light-green text-shamiri-green",
  },
  TICKET_CANCELLED: {
    event: "Cancelled",
    text: "was cancelled",
    headline: "cancelled a ticket you hold",
    why: "You got this because you held this ticket.",
    icon: CircleX,
    tone: "bg-muted text-shamiri-text-dark-grey",
  },
  TICKET_COMMENTED: {
    event: "New comment",
    text: "has a new comment",
    headline: "commented on a ticket",
    why: "You got this because you raised or hold this ticket.",
    icon: MessageSquare,
    tone: "bg-shamiri-new-light-blue text-shamiri-new-blue",
  },
  TICKET_STARTED: {
    event: "Work started",
    text: "was started",
    inAppOnly: true,
    icon: Play,
    tone: "bg-shamiri-new-light-blue text-shamiri-new-blue",
  },
  TICKET_PRIORITY_CHANGED: {
    event: "Priority changed",
    text: "had its priority changed",
    inAppOnly: true,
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
