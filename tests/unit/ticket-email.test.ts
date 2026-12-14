import { describe, expect, it } from "vitest";

import { renderTicketEmail, TICKET_EMAIL } from "#/lib/ticket-email";

const ticket = {
  visibleId: 142,
  subject: "Fellow stipends <b>missing</b> for March",
  category: "OPERATIONS",
  priority: "HIGH" as const,
  creatorName: "Brian Otieno",
};
const link = "https://hub.example.com/tickets/ticket_1";

describe("renderTicketEmail", () => {
  it("names who acted and lists where the ticket stands", () => {
    const email = renderTicketEmail({
      type: "TICKET_ESCALATED",
      actorName: "Jane Mwangi",
      ticket,
      link,
    });
    expect(email.subject).toBe(
      "Ticket #142: Fellow stipends <b>missing</b> for March was escalated to you",
    );
    expect(email.html).toContain("Jane Mwangi escalated a ticket to you");
    expect(email.html).toContain(`href="${link}"`);
    expect(email.text).toBe(
      [
        "Jane Mwangi escalated a ticket to you: Fellow stipends <b>missing</b> for March",
        "",
        "Ticket: #142",
        "Category: Operations",
        "Priority: High",
        "Raised by: Brian Otieno",
        "",
        `Open ticket: ${link}`,
        "",
        "You got this because the ticket is now yours. Reply on the ticket, not to this email.",
      ].join("\n"),
    );
  });

  it("escapes what people typed", () => {
    const { html } = renderTicketEmail({
      type: "TICKET_COMMENTED",
      actorName: '<img src=x onerror="alert(1)">',
      ticket,
      link,
    });
    expect(html).not.toContain("<b>missing</b>");
    expect(html).not.toContain("<img");
    expect(html).toContain("&lt;b&gt;missing&lt;/b&gt;");
  });

  it("says what happened without an actor when the system acted", () => {
    const { html } = renderTicketEmail({
      type: "TICKET_ESCALATED",
      actorName: null,
      ticket: { ...ticket, creatorName: null },
      link,
    });
    expect(html).toContain("A ticket was escalated to you");
    expect(html).not.toContain("Raised by");
  });
});

describe("TICKET_EMAIL", () => {
  it("emails every type but work started and priority changes", () => {
    const inAppOnly = Object.entries(TICKET_EMAIL)
      .filter(([, email]) => email.inAppOnly)
      .map(([type]) => type);
    expect(inAppOnly.toSorted()).toEqual(["TICKET_PRIORITY_CHANGED", "TICKET_STARTED"]);
  });
});
