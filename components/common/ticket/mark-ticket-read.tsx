"use client";

import { useEffect } from "react";

import { markTicketNotificationsRead } from "#/lib/actions/notifications";

export function MarkTicketRead({ ticketId, eventCount }: { ticketId: string; eventCount: number }) {
  // Re-runs as the thread grows, since a refresh can show events the reader was notified of.
  // effect: runs once the page has loaded, so its refresh() of the bell never races the navigation
  useEffect(() => {
    void markTicketNotificationsRead(ticketId);
  }, [ticketId, eventCount]);
  return null;
}
