import "server-only";

import { inArray, sql } from "drizzle-orm";

import { db } from "#/db/client";
import type { AdminTeam, ImplementerRole } from "#/db/enums";

export type UserRoleNameMap = Map<
  string,
  { role: ImplementerRole; name: string | null; team: AdminTeam | null; hub: string | null } | null
>;

// `hubColumn` is the membership's hub; admins work across hubs, so have none.
const ROLE_NAME_CONFIG: {
  role: ImplementerRole;
  table: string;
  column: string;
  hubColumn: string | null;
}[] = [
  { role: "FELLOW", table: "fellows", column: "fellow_name", hubColumn: "hub_id" },
  { role: "SUPERVISOR", table: "supervisors", column: "supervisor_name", hubColumn: "hub_id" },
  {
    role: "HUB_COORDINATOR",
    table: "hub_coordinators",
    column: "coordinator_name",
    hubColumn: "assigned_hub_id",
  },
  {
    role: "CLINICAL_LEAD",
    table: "clinical_leads",
    column: "clinical_lead_name",
    hubColumn: "assigned_hub_id",
  },
  { role: "CLINICAL_TEAM", table: "clinical_teams", column: "name", hubColumn: "assigned_hub_id" },
  { role: "ADMIN", table: "admin_users", column: "name", hubColumn: null },
];

// Names live on each role's profile, not on the user.
export async function getUserNamesAndRolesById(
  userIds: string[],
  /** Leave out to take a name from any of the user's memberships. */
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
    ORDER BY im.id DESC
  `);

  for (const row of rows) {
    // The newest membership with a name gives the role, name and hub together, so they never mix
    // and a promoted user shows their current role.
    // Another membership's row has no team, so it must not hide the admin one's.
    const earlier = result.get(row.user_id);
    const team = earlier?.team ?? row.team;
    if (!earlier || (earlier.name === null && row.name !== null)) {
      result.set(row.user_id, { role: row.role, name: row.name, team, hub: row.hub });
    } else {
      result.set(row.user_id, { ...earlier, team });
    }
  }

  return result;
}
