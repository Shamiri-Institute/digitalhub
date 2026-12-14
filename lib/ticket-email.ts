// The ticket notification email. Tables and inline styles, because Gmail and Outlook drop most of
// a <style> block. As in the app, headings are Figtree and the rest Inter, where the client loads
// web fonts; elsewhere both fall back to Arial.

import type { NotificationType, TicketPriorityLevel } from "#/db/enums";
import { sentenceLabel } from "#/lib/utils";

/** Follows the ticket's subject: "Laptop won't start was escalated to you". */
const NOTIFICATION_TEXT: Record<NotificationType, string> = {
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

export type TicketEmailInput = {
  type: NotificationType;
  actorName: string | null;
  ticket: {
    visibleId: number;
    subject: string;
    category: string;
    priority: TicketPriorityLevel;
    creatorName: string | null;
  };
  link: string;
};

// What the actor did, said to the reader.
const HEADLINE: Partial<Record<NotificationType, string>> = {
  TICKET_ASSIGNED: "sent you a new ticket",
  TICKET_ESCALATED: "escalated a ticket to you",
  TICKET_REASSIGNED: "reassigned a ticket to you",
  TICKET_REOPENED: "reopened a ticket and sent it to you",
  TICKET_RESOLVED: "resolved your ticket",
  TICKET_CANCELLED: "cancelled a ticket you hold",
  TICKET_COMMENTED: "commented on a ticket",
};

const WHY: Partial<Record<NotificationType, string>> = {
  TICKET_RESOLVED: "You got this because you raised this ticket.",
  TICKET_CANCELLED: "You got this because you held this ticket.",
  TICKET_COMMENTED: "You got this because you raised or hold this ticket.",
};
const WHY_HOLDER = "You got this because the ticket is now yours.";

const PRIORITY_COLOUR: Partial<Record<TicketPriorityLevel, string>> = {
  HIGH: "#a35700",
  URGENT: "#cb1515",
};

const FONT = "Inter, Arial, Helvetica, sans-serif";
const HEADING_FONT = "Figtree, Arial, Helvetica, sans-serif";
// Fills the inbox preview after the preheader, so the body's first words don't run on into it.
const PREVIEW_PADDING = "&#847;&zwnj;&nbsp;".repeat(60);

function escape(text: string) {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function renderTicketEmail({ type, actorName, ticket, link }: TicketEmailInput) {
  const subject = `Ticket #${ticket.visibleId}: ${ticket.subject} ${NOTIFICATION_TEXT[type]}`;
  const headline =
    actorName && HEADLINE[type]
      ? `${actorName} ${HEADLINE[type]}`
      : `A ticket ${NOTIFICATION_TEXT[type]}`;
  const why = `${WHY[type] ?? WHY_HOLDER} Reply on the ticket, not to this email.`;
  const details: [string, string, string?][] = [
    ["Ticket", `#${ticket.visibleId}`],
    ["Category", sentenceLabel(ticket.category)],
    ["Priority", sentenceLabel(ticket.priority), PRIORITY_COLOUR[ticket.priority]],
    ...(ticket.creatorName ? [["Raised by", ticket.creatorName] as [string, string]] : []),
  ];

  const rows = details
    .map(
      ([label, value, colour], i) => `
              <tr>
                <td style="padding:10px 14px;font-size:14px;color:#686868;${i > 0 ? "border-top:1px solid #e8e8e8;" : ""}">${label}</td>
                <td align="right" style="padding:10px 14px;font-size:14px;font-weight:500;color:${colour ?? "#1c1c1c"};${i > 0 ? "border-top:1px solid #e8e8e8;" : ""}">${escape(value)}</td>
              </tr>`,
    )
    .join("");

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<title>${escape(subject)}</title>
<link href="https://fonts.googleapis.com/css2?family=Figtree:wght@600&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
</head>
<body style="margin:0;padding:0;background:#f7f7f7;">
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">${escape(headline)}${PREVIEW_PADDING}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f7f7f7;font-family:${FONT};color:#1c1c1c;">
  <tr>
    <td align="center" style="padding:24px 16px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;">
        <tr>
          <td style="background:#ffffff;border:1px solid #e8e8e8;border-radius:8px;padding:28px 24px;">
            <p style="margin:0 0 28px;font-family:${HEADING_FONT};font-size:18px;font-weight:600;color:#0069cc;">Shamiri Hub</p>
            <h1 style="margin:0 0 8px;font-family:${HEADING_FONT};font-size:22px;line-height:1.3;font-weight:600;color:#1c1c1c;">${escape(headline)}</h1>
            <p style="margin:0 0 20px;font-size:15px;line-height:1.5;color:#585757;">${escape(ticket.subject)}</p>
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #e8e8e8;border-radius:6px;border-collapse:separate;margin:0 0 24px;">${rows}
            </table>
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
              <tr>
                <td align="center" style="background:#0069cc;border-radius:6px;mso-padding-alt:13px 16px;">
                  <a href="${escape(link)}" style="display:block;padding:13px 16px;font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;">Open ticket</a>
                </td>
              </tr>
            </table>
          </td>
        </tr>
        <tr>
          <td style="padding:16px 24px 0;font-size:12px;line-height:1.5;color:#686868;">${why}</td>
        </tr>
      </table>
    </td>
  </tr>
</table>
</body>
</html>`;

  const text = [
    `${headline}: ${ticket.subject}`,
    "",
    ...details.map(([label, value]) => `${label}: ${value}`),
    "",
    `Open ticket: ${link}`,
    "",
    why,
  ].join("\n");

  return { subject, html, text };
}
