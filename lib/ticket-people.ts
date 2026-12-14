import "server-only";

import { inArray, sql } from "drizzle-orm";

import { db } from "#/db/client";
import type { AdminTeam, ImplementerRole } from "#/db/enums";
import { ROLE_NAME_CONFIG, type UserRoleNameMap } from "#/lib/actions/ticket/types";

/** Each person's name and role from their role profile, which is where the platform keeps names. */
export async function getUserNamesAndRolesById(
  userIds: string[],
  /** Leave out to take a name from any of the person's memberships. */
  implementerId?: string,
): Promise<UserRoleNameMap> {
  const result: UserRoleNameMap = new Map();
  if (userIds.length === 0) return result;

  const coalesceSql = ROLE_NAME_CONFIG.map((c) => `${c.table}.${c.column}`).join(", ");
  const hubSql = ROLE_NAME_CONFIG.flatMap((c) =>
    c.hubColumn ? [`${c.table}.${c.hubColumn}`] : [],
  ).join(", ");
  const joinsSql = ROLE_NAME_CONFIG.map(
    (c) =>
      `LEFT JOIN ${c.table} ON ${c.table}.id = im.identifier AND im.role = '${c.role}'::implementer_roles`,
  ).join("\n");

  const { rows } = await db.execute<{
    user_id: string;
    role: ImplementerRole;
    name: string | null;
    team: AdminTeam | null;
    hub: string | null;
  }>(sql`
    SELECT
      im.user_id,
      im.role::text AS role,
      COALESCE(${sql.raw(coalesceSql)}) AS name,
      admin_users.team::text AS team,
      hubs.hub_name AS hub
    FROM implementer_members im
    ${sql.raw(joinsSql)}
    LEFT JOIN hubs ON hubs.id = COALESCE(${sql.raw(hubSql)})
    WHERE ${inArray(sql`im.user_id`, userIds)}
      ${implementerId ? sql`AND im.implementer_id = ${implementerId}` : sql``}
  `);

  for (const row of rows) {
    // Another membership's row has no team or name, so it must not hide the one that has.
    const earlier = result.get(row.user_id);
    const team = row.team ?? earlier?.team ?? null;
    const name = row.name ?? earlier?.name ?? null;
    result.set(`${row.user_id}`, { role: row.role, name, team, hub: row.hub });
  }

  return result;
}
