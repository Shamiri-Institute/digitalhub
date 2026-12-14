import { formatDistanceToNowStrict } from "date-fns";

import type { NotificationPage } from "#/lib/notifications";

/** What a notification is about. Only tickets for now; another kind of subject adds a case here. */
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
