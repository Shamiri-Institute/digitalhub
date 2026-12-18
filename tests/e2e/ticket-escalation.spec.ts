import { asc, eq, sql } from "drizzle-orm";

import { db } from "#/db/client";
import { notifications, tickets } from "#/db/schema";
import { expect, test } from "#/tests/fixtures";
import {
  deleteTickets,
  signableMember,
  signInWithEmail,
  required,
  uniqueSuffix,
} from "#/tests/helpers";
import { getUrl, searchRows } from "#/tests/pages/helpers";
import { openTicket, takeAction } from "#/tests/pages/tickets";

type Fixture = {
  fellowEmail: string;
  supervisorEmail: string;
  clinicalLeadEmail: string;
  fellowMembershipId: number;
  clinicalLeadMembershipId: number;
};

// A fellow, their supervisor, and the one clinical lead of the supervisor's hub, so the escalation
// has a single recipient to reach.
async function pickClinicalChain() {
  const {
    rows: [row],
  } = await db.execute<Fixture>(sql`
    select fu.email as "fellowEmail", su.email as "supervisorEmail", cu.email as "clinicalLeadEmail",
      m.id as "fellowMembershipId", cm.id as "clinicalLeadMembershipId"
    from fellows f
    join implementer_members m on m.identifier = f.id and m.role = 'FELLOW'
    join users fu on fu.id = m.user_id
    join supervisors sv on sv.id = f.supervisor_id
    join implementer_members sm on sm.identifier = sv.id and sm.role = 'SUPERVISOR'
      and ${signableMember("sm")}
    join users su on su.id = sm.user_id
    join clinical_leads cl on cl.assigned_hub_id = sv.hub_id
    join implementer_members cm on cm.identifier = cl.id and cm.role = 'CLINICAL_LEAD'
      and ${signableMember("cm")}
    join users cu on cu.id = cm.user_id
    where ${signableMember()}
      and (select count(*) from clinical_leads o
        join implementer_members om on om.identifier = o.id and om.role = 'CLINICAL_LEAD'
        where o.assigned_hub_id = sv.hub_id) = 1
      and (select count(*) from implementer_members o
        where o.identifier = sv.id and o.role = 'SUPERVISOR') = 1
    order by fu.email
    limit 1`);
  return row;
}

test("a supervisor escalates a fellow's clinical ticket to the hub's clinical lead", async ({
  page,
  context,
  undo,
}) => {
  test.slow();
  const fixture = await pickClinicalChain();
  required(fixture, "a fellow whose supervisor's hub has one clinical lead");
  const subject = `E2E clinical escalation ${uniqueSuffix()}`;
  undo(() => deleteTickets(subject));

  await signInWithEmail(context, fixture.fellowEmail);
  await page.goto(getUrl("/fel/tickets"));
  await page.getByRole("button", { name: "New ticket" }).click();
  const newTicket = page.getByRole("dialog");
  await newTicket.getByPlaceholder("Enter ticket subject").fill(subject);
  await newTicket.getByPlaceholder("Describe the issue").fill("A student needs clinical support.");
  await newTicket.getByRole("combobox").first().click();
  await page.getByRole("option", { name: "CLINICAL" }).click();
  await newTicket.getByRole("button", { name: "Submit" }).click();
  await expect(newTicket).toBeHidden();

  await signInWithEmail(context, fixture.supervisorEmail);
  await openTicket(page, "/sc/tickets", subject);
  await takeAction(page, "Escalate", "Needs a clinical lead.");

  await signInWithEmail(context, fixture.clinicalLeadEmail);
  await page.goto(getUrl("/cl/tickets"));
  await expect(await searchRows(page, subject)).toBeVisible();

  // The ticket remembers the role it was raised in and the one it is now held in, so a
  // notification to either opens in that role.
  const [ticket] = await db
    .select({
      id: tickets.id,
      createdByMembershipId: tickets.createdByMembershipId,
      holderMembershipId: tickets.holderMembershipId,
    })
    .from(tickets)
    .where(eq(tickets.subject, subject));
  required(ticket, "the ticket");
  expect(ticket).toMatchObject({
    createdByMembershipId: fixture.fellowMembershipId,
    holderMembershipId: fixture.clinicalLeadMembershipId,
  });

  await openTicket(page, "/cl/tickets", subject);
  await takeAction(page, "Resolve", "Followed up with the student.");
  const sent = await db
    .select({ event: notifications.event, membershipId: notifications.recipientMembershipId })
    .from(notifications)
    .where(eq(notifications.subjectId, ticket.id))
    .orderBy(asc(notifications.createdAt));
  expect(sent).toEqual([
    { event: "ASSIGNED", membershipId: expect.any(Number) },
    { event: "ESCALATED", membershipId: fixture.clinicalLeadMembershipId },
    { event: "RESOLVED", membershipId: fixture.fellowMembershipId },
  ]);
});
