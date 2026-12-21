import { eq, sql } from "drizzle-orm";

import { db } from "#/db/client";
import { clinicalTeam, implementerMember, notifications, ticketEvents, tickets } from "#/db/schema";
import { expect, test } from "#/tests/fixtures";
import { createAdminCopy, required, signInWithEmail, uniqueSuffix } from "#/tests/helpers";
import { getUrl } from "#/tests/pages/helpers";

type Fixture = { adminId: string; implementerId: string; hubId: string; otherUserId: string };

// An admin of an implementer in the default project, one of its hubs, and another user to raise the
// ticket and own a notification the test user must not open.
async function pickFixture() {
  const {
    rows: [row],
  } = await db.execute<Fixture>(sql`
    select m.user_id as "adminId", m.implementer_id as "implementerId", h.id as "hubId",
      (select o.user_id from implementer_members o
        where o.implementer_id = m.implementer_id and o.user_id <> m.user_id
        order by o.user_id limit 1) as "otherUserId"
    from implementer_members m
    join hubs h on h.implementer_id = m.implementer_id
    join projects p on p.id = h.project_id and p.is_default
    where m.role = 'ADMIN'
    order by m.user_id, h.id
    limit 1`);
  return row;
}

test("a notification opens its ticket in the role it was for, and is then read", async ({
  page,
  context,
  undo,
}) => {
  const fixture = await pickFixture();
  required(fixture?.otherUserId, "an admin in the default project and another member");
  const subject = `E2E notification link ${uniqueSuffix()}`;

  // A new user, so no seeded user gains a second role while other specs run. Their admin role is
  // active; the clinical team role is older, so the link has to switch to it.
  const copy = await createAdminCopy(fixture.adminId);
  undo(copy.remove);
  await db
    .update(implementerMember)
    .set({ updatedAt: new Date() })
    .where(eq(implementerMember.userId, copy.id));
  const [profile] = await db
    .insert(clinicalTeam)
    .values({
      name: "E2E Clinical Team",
      email: `e2e-ct-${uniqueSuffix()}@example.com`,
      assignedHubId: fixture.hubId,
      implementerId: fixture.implementerId,
    })
    .returning({ id: clinicalTeam.id });
  required(profile, "the clinical team profile");
  undo(async () => {
    // A profile can't be deleted while a membership names it.
    await db.delete(implementerMember).where(eq(implementerMember.identifier, profile.id));
    await db.delete(clinicalTeam).where(eq(clinicalTeam.id, profile.id));
  });
  const [teamRole] = await db
    .insert(implementerMember)
    .values({
      userId: copy.id,
      implementerId: fixture.implementerId,
      identifier: profile.id,
      role: "CLINICAL_TEAM",
      updatedAt: new Date("2000-01-01"),
    })
    .returning({ id: implementerMember.id });
  required(teamRole, "the clinical team membership");

  const [ticket] = await db
    .insert(tickets)
    .values({
      createdById: fixture.otherUserId,
      holderId: copy.id,
      subject,
      description: "Raised by the notification link test.",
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
  const [mine, theirs] = await db
    .insert(notifications)
    .values(
      [
        { recipientId: copy.id, recipientMembershipId: teamRole.id },
        { recipientId: fixture.otherUserId, recipientMembershipId: null },
      ].map((recipient) => ({
        ...recipient,
        actorId: fixture.otherUserId,
        subjectType: "TICKET",
        subjectId: ticket.id,
        event: "ASSIGNED",
      })),
    )
    .returning({ id: notifications.id });
  required(mine, "the notification");
  required(theirs, "another user's notification");

  const readAt = async () =>
    (
      await db
        .select({ readAt: notifications.readAt })
        .from(notifications)
        .where(eq(notifications.id, mine.id))
    )[0]?.readAt;

  await signInWithEmail(context, copy.email);
  // A prefetch of the link must neither read it nor switch role.
  const prefetch = await context.request.get(getUrl(`/notifications/${mine.id}`), {
    headers: { "next-router-prefetch": "1" },
    maxRedirects: 0,
  });
  expect(prefetch.status()).toBe(204);
  expect(await readAt()).toBeNull();

  await page.goto(getUrl(`/notifications/${mine.id}`));

  await expect(page).toHaveURL(getUrl(`/ct/tickets/${ticket.id}`));
  await expect(page.getByRole("heading", { level: 1, name: subject })).toBeVisible();
  expect(await readAt()).not.toBeNull();
  const [active] = await db
    .select({ id: implementerMember.id })
    .from(implementerMember)
    .where(eq(implementerMember.userId, copy.id))
    .orderBy(sql`${implementerMember.updatedAt} desc nulls last`)
    .limit(1);
  expect(active?.id).toBe(teamRole.id);

  // Another user's notification lands on the shell's "no longer available" page, not a bare 404.
  const response = await page.goto(getUrl(`/notifications/${theirs.id}`));
  expect(response?.status()).toBe(404);
  await expect(page).toHaveURL(getUrl("/notifications/unavailable"));
  await expect(page.getByRole("heading", { level: 1, name: "No longer available" })).toBeVisible();
});

test("opening a ticket's page marks its notifications read", async ({ page, context, undo }) => {
  const fixture = await pickFixture();
  required(fixture?.otherUserId, "an admin in the default project and another member");
  const copy = await createAdminCopy(fixture.adminId);
  undo(copy.remove);
  const subject = `E2E notification read on open ${uniqueSuffix()}`;
  const [ticket] = await db
    .insert(tickets)
    .values({
      createdById: fixture.otherUserId,
      holderId: copy.id,
      subject,
      description: "Raised by the notification link test.",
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
  const [notification] = await db
    .insert(notifications)
    .values({
      recipientId: copy.id,
      actorId: fixture.otherUserId,
      subjectType: "TICKET",
      subjectId: ticket.id,
      event: "ASSIGNED",
    })
    .returning({ id: notifications.id });
  required(notification, "the notification");

  await signInWithEmail(context, copy.email);
  await page.goto(getUrl(`/admin/tickets/${ticket.id}`));
  await expect(page.getByRole("heading", { level: 1, name: subject })).toBeVisible();
  await expect
    .poll(async () => {
      const [row] = await db
        .select({ readAt: notifications.readAt })
        .from(notifications)
        .where(eq(notifications.id, notification.id));
      return row?.readAt;
    })
    .not.toBeNull();
});
