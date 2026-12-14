import type {
  ImplementerRole,
  NotificationType,
  TicketPriorityLevel,
  TicketStatus,
} from "#/db/enums";
import type { BadgeProps } from "#/components/ui/badge";
import type { TicketPerson } from "#/lib/actions/ticket/types";
import { sentenceLabel } from "#/lib/utils";

export const prioritiesLowToHigh: TicketPriorityLevel[] = ["LOW", "MEDIUM", "HIGH", "URGENT"];

export const statusBadgeVariant: Record<TicketStatus, BadgeProps["variant"]> = {
  OPEN: "outline-solid",
  IN_PROGRESS: "default",
  ESCALATED: "destructive",
  RESOLVED: "shamiri-green",
  CLOSED: "secondary",
  CANCELLED: "secondary",
};

// Everyone who runs a hub has the hub coordinator role, and the UI calls them all hub managers.
// The clinical team role names a group, so one of them is a member.
export function roleLabel(role: ImplementerRole) {
  if (role === "HUB_COORDINATOR") return "Hub manager";
  if (role === "CLINICAL_TEAM") return "Clinical team member";
  return sentenceLabel(role);
}

export const priorityBadgeVariant: Partial<Record<TicketPriorityLevel, BadgeProps["variant"]>> = {
  HIGH: "warning",
  URGENT: "destructive",
};

export function personName(person: TicketPerson, viewerId?: string | null) {
  if (viewerId && person.userId === viewerId) return "You";
  return person.name ?? "Unknown";
}

/** A notification's event under its subject in the notification panel. */
export const NOTIFICATION_EVENT: Record<NotificationType, string> = {
  TICKET_ASSIGNED: "Assigned to you",
  TICKET_ESCALATED: "Escalated to you",
  TICKET_REASSIGNED: "Reassigned to you",
  TICKET_REOPENED: "Reopened and sent to you",
  TICKET_RESOLVED: "Resolved",
  TICKET_CANCELLED: "Cancelled",
  TICKET_COMMENTED: "New comment",
  TICKET_STARTED: "Work started",
  TICKET_PRIORITY_CHANGED: "Priority changed",
};

/** Follows the ticket's subject: "Laptop won't start was escalated to you". */
export const NOTIFICATION_TEXT: Record<NotificationType, string> = {
  TICKET_ASSIGNED: "was assigned to you",
  TICKET_ESCALATED: "was escalated to you",
  TICKET_REASSIGNED: "was reassigned to you",
  TICKET_REOPENED: "was reopened and sent to you",
  TICKET_RESOLVED: "was resolved",
  TICKET_CANCELLED: "was cancelled",
  TICKET_COMMENTED: "has a new comment",
  TICKET_STARTED: "was started",
  TICKET_PRIORITY_CHANGED: "had its priority changed",
};
