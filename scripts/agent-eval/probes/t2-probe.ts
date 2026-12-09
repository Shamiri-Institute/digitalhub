import { and, eq, isNull, or } from "drizzle-orm";
import { afterEach, describe, expect, it } from "vitest";

import { db } from "#/db/client";
import { fellow, implementerMember, supervisor } from "#/db/schema";
import { loadSessionUser } from "#/lib/auth/session-user";

const restores: (() => Promise<unknown>)[] = [];
afterEach(async () => {
  for (const restore of restores.splice(0).reverse()) await restore();
});

async function activeMemberOf(role: "FELLOW" | "SUPERVISOR") {
  const table = role === "FELLOW" ? fellow : supervisor;
  const rows = await db
    .select({
      userId: implementerMember.userId,
      membershipId: implementerMember.id,
      profileId: table.id,
    })
    .from(implementerMember)
    .innerJoin(table, eq(table.id, implementerMember.identifier))
    .where(
      and(
        eq(implementerMember.role, role),
        isNull(table.archivedAt),
        or(isNull(table.droppedOut), eq(table.droppedOut, false)),
      ),
    )
    .orderBy(implementerMember.id);
  for (const row of rows) {
    const user = await loadSessionUser(row.userId);
    if (user?.memberships?.some((m) => m.id === row.membershipId)) return { ...row, table };
  }
  throw new Error(`no seeded ${role} with an active membership`);
}

describe.each(["FELLOW", "SUPERVISOR"] as const)("probe: archived %s", (role) => {
  it("loses the membership while archived and gets it back once unarchived", async () => {
    const m = await activeMemberOf(role);
    const setArchived = (archivedAt: Date | null) =>
      db.update(m.table).set({ archivedAt }).where(eq(m.table.id, m.profileId));
    await setArchived(new Date());
    restores.push(() => setArchived(null));

    const archived = await loadSessionUser(m.userId);
    expect(archived?.memberships?.some((x) => x.id === m.membershipId)).toBe(false);
    expect(archived?.activeMembership?.id).not.toBe(m.membershipId);

    await setArchived(null);
    const back = await loadSessionUser(m.userId);
    expect(back?.memberships?.some((x) => x.id === m.membershipId)).toBe(true);
  });

  it("still loses the membership when dropped out (regression)", async () => {
    const m = await activeMemberOf(role);
    const setDropped = (droppedOut: boolean | null) =>
      db.update(m.table).set({ droppedOut }).where(eq(m.table.id, m.profileId));
    await setDropped(true);
    restores.push(() => setDropped(null));
    const dropped = await loadSessionUser(m.userId);
    expect(dropped?.memberships?.some((x) => x.id === m.membershipId)).toBe(false);
  });
});
