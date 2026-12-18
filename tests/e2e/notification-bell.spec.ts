import { and, eq, isNull, sql } from "drizzle-orm";

import { db } from "#/db/client";
import { notifications, ticketEvents, tickets } from "#/db/schema";
import { expect, test } from "#/tests/fixtures";
import { createAdminCopy, required, signInWithEmail, uniqueSuffix } from "#/tests/helpers";
import { getUrl } from "#/tests/pages/helpers";

// The bell shows this many notifications before "Show more".
const PAGE_SIZE = 20;

// An admin in the default project to copy, and another member of their implementer to act.
async function pickFixture() {
  const {
    rows: [row],
  } = await db.execute<{ adminId: string; otherUserId: string }>(sql`
    select m.user_id as "adminId",
      (select o.user_id from implementer_members o
        where o.implementer_id = m.implementer_id and o.user_id <> m.user_id
        order by o.user_id limit 1) as "otherUserId"
    from implementer_members m
    join hubs h on h.implementer_id = m.implementer_id
    join projects p on p.id = h.project_id and p.is_default
    where m.role = 'ADMIN'
    order by m.user_id
    limit 1`);
  return row;
}

test("the bell counts, lists, pages and clears a user's notifications", async ({
  page,
  context,
  undo,
}) => {
  const fixture = await pickFixture();
  required(fixture?.otherUserId, "an admin in the default project and another member");
  // A new user, so the count holds only this test's notifications.
  const copy = await createAdminCopy(fixture.adminId);
  undo(copy.remove);
  const subject = `E2E notification bell ${uniqueSuffix()}`;
  const [ticket] = await db
    .insert(tickets)
    .values({
      createdById: fixture.otherUserId,
      holderId: copy.id,
      subject,
      description: "Raised by the notification bell test.",
      category: "TECH",
    })
    .returning({ id: tickets.id });
  required(ticket, "the ticket");
  undo(async () => {
    await db.delete(notifications).where(eq(notifications.subjectId, ticket.id));
    await db.delete(ticketEvents).where(eq(ticketEvents.ticketId, ticket.id));
    await db.delete(tickets).where(eq(tickets.id, ticket.id));
  });
  await db.insert(ticketEvents).values({
    ticketId: ticket.id,
    kind: "CREATED",
    actorId: fixture.otherUserId,
    assigneeId: copy.id,
  });
  const total = PAGE_SIZE + 1;
  await db.insert(notifications).values(
    Array.from({ length: total }, (_, i) => ({
      recipientId: copy.id,
      actorId: fixture.otherUserId,
      subjectType: "TICKET",
      subjectId: ticket.id,
      event: "COMMENTED",
      createdAt: new Date(Date.now() - i * 60_000),
    })),
  );

  await signInWithEmail(context, copy.email);
  await page.goto(getUrl("/admin/tickets"));
  // One bell for every screen width, so one count request per page.
  await expect(
    page.getByRole("button", { name: /^Notifications/, includeHidden: true }),
  ).toHaveCount(1);
  await page.getByRole("button", { name: `Notifications, ${total} unread` }).click();

  const panel = page.getByRole("dialog", { name: "Notifications" });
  const rows = panel.getByRole("link", { name: subject });
  await expect(rows).toHaveCount(PAGE_SIZE);
  await expect(rows.first()).toContainText("commented on a ticket");
  await panel.getByRole("button", { name: "Show more" }).click();
  await expect(rows).toHaveCount(total);
  await expect(panel.getByRole("button", { name: "Show more" })).toBeHidden();

  await panel.getByRole("button", { name: "Mark all as read" }).click();
  await expect(panel.getByRole("region", { name: "Earlier" }).getByRole("link")).toHaveCount(total);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Notifications", exact: true })).toBeVisible();
  const unread = await db
    .select({ id: notifications.id })
    .from(notifications)
    .where(and(eq(notifications.recipientId, copy.id), isNull(notifications.readAt)));
  expect(unread).toHaveLength(0);

  await page.getByRole("button", { name: "Notifications", exact: true }).click();
  await rows.first().click();
  await expect(page).toHaveURL(getUrl(`/admin/tickets/${ticket.id}`));
  await expect(page.getByRole("heading", { level: 1, name: subject })).toBeVisible();
});
